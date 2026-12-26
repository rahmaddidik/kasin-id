import type { Pool } from "pg";
import { CHAT_ALLOWED_ROUTES, CHAT_LIMITS } from "@/constants/chat";
import { readHouseholdAnalyticsReport } from "@/lib/analyticsLedger";
import { readAssetOverview } from "@/lib/assetsLedger";
import { queryHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import type { ChatDraftProposal } from "@/lib/chatActionHelpers";
import { executeChatDraftTool } from "@/lib/chatActionTools";
import type { ChatMember } from "@/lib/chatLedger";
import { queryDashboardSummary } from "@/lib/dashboardQuery";
import { readHouseholdDebtOverview } from "@/lib/debtsLedger";
import {
  formatHouseholdPeriodLabel,
  resolvePaydayPeriod,
} from "@/lib/householdPeriods";
import { readHouseholdSettings } from "@/lib/householdSettings";
import { readHouseholdPlannerOverview } from "@/lib/plannersLedger";
import type { ChatMessageLink, ChatQuickReply } from "@/schemas/chat.schema";
import { formatIsoDate } from "@/utils/dateFormat";
import { runSimulation } from "./chatSimulations";
import {
  APP_GUIDE_TOPICS,
  analyticsArgsSchema,
  budgetArgsSchema,
  CHAT_TOOL_DECLARATIONS,
  CHAT_TOOL_STATUS_LABELS,
  guideArgsSchema,
  overviewArgsSchema,
  searchArgsSchema,
} from "./chatToolDeclarations";

export { CHAT_TOOL_DECLARATIONS, CHAT_TOOL_STATUS_LABELS };

export interface ChatToolContext {
  pool: Pool;
  member: ChatMember;
  now?: Date;
}

export interface ChatToolResult {
  data: Record<string, unknown>;
  statusLabel: string;
  link?: ChatMessageLink;
  dataFetchedAt?: string;
  usedLedgerData: boolean;
  draftProposal?: ChatDraftProposal;
  quickReplies?: ChatQuickReply[];
}

async function runSearchTransactions(
  context: ChatToolContext,
  rawArgs: unknown,
  now: Date,
): Promise<ChatToolResult> {
  const args = searchArgsSchema.parse(rawArgs ?? {});
  const { pool, member } = context;
  const conditions = [
    "t.household_id = $1",
    "t.occurred_at <= $2::timestamptz",
  ];
  const values: unknown[] = [member.householdId, now];

  const client = await pool.connect();
  let periodRangeLabel: string | undefined;
  try {
    const {
      rows: [house],
    } = await client.query<{ timezone: string; cutoff_day: number }>(
      "SELECT timezone, cutoff_day FROM households WHERE id = $1",
      [member.householdId],
    );
    if (!house) throw new Error("Buku kas tidak ditemukan.");

    if (args.period === "month" || args.period === "previous_month") {
      const bounds = await resolvePaydayPeriod(
        client,
        member.householdId,
        now,
        args.period === "previous_month" ? 1 : 0,
      );
      values.push(bounds.startsAt, bounds.endsAt);
      conditions.push(
        `t.occurred_at >= $${values.length - 1}::timestamptz AND t.occurred_at < $${values.length}::timestamptz`,
      );
      periodRangeLabel = formatHouseholdPeriodLabel(
        bounds.startsAt,
        bounds.endsAt,
        bounds.timezone,
      );
    } else if (args.period === "day") {
      values.push(house.timezone);
      conditions.push(
        `t.occurred_at >= (date_trunc('day', $2::timestamptz AT TIME ZONE $${values.length}) AT TIME ZONE $${values.length})`,
      );
    } else if (args.period === "week") {
      values.push(house.timezone);
      conditions.push(
        `t.occurred_at >= ((date_trunc('day', $2::timestamptz AT TIME ZONE $${values.length}) - interval '6 days') AT TIME ZONE $${values.length})`,
      );
    } else if (args.period === "year") {
      values.push(house.timezone);
      conditions.push(
        `t.occurred_at >= (date_trunc('year', $2::timestamptz AT TIME ZONE $${values.length}) AT TIME ZONE $${values.length})`,
      );
    }

    if (args.fromDate) {
      values.push(`${args.fromDate}T00:00:00+07:00`);
      conditions.push(`t.occurred_at >= $${values.length}::timestamptz`);
    }
    if (args.toDate) {
      values.push(`${args.toDate}T23:59:59+07:00`);
      conditions.push(`t.occurred_at <= $${values.length}::timestamptz`);
    }
    if (args.type) {
      values.push(args.type);
      conditions.push(`t.type = $${values.length}`);
    }
    if (args.categoryGroup) {
      values.push(args.categoryGroup);
      conditions.push(`t.category_group = $${values.length}`);
    }
    if (args.accountName) {
      values.push(`%${args.accountName}%`);
      conditions.push(
        `(a.name ILIKE $${values.length} OR COALESCE(target.name, '') ILIKE $${values.length})`,
      );
    }
    if (args.search) {
      values.push(`%${args.search}%`);
      const idx = values.length;
      conditions.push(
        `(t.title ILIKE $${idx} OR COALESCE(t.merchant, '') ILIKE $${idx} OR t.sub_category ILIKE $${idx} OR COALESCE(t.note, '') ILIKE $${idx})`,
      );
    }

    const whereSql = conditions.join(" AND ");
    const {
      rows: [summary],
    } = await client.query<{
      total_count: number;
      total_income: string;
      total_expense: string;
      total_transfer: string;
    }>(
      `SELECT count(*)::int AS total_count,
              COALESCE(sum(t.amount) FILTER (WHERE t.type = 'income'), 0)::text AS total_income,
              COALESCE(sum(t.amount) FILTER (WHERE t.type = 'expense'), 0)::text AS total_expense,
              COALESCE(sum(t.amount) FILTER (WHERE t.type = 'transfer'), 0)::text AS total_transfer
       FROM transactions t
       JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
       LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
       WHERE ${whereSql}`,
      values,
    );

    const pageSize = CHAT_LIMITS.searchPageSize;
    const offset = (args.page - 1) * pageSize;
    const { rows: items } = await client.query<{
      id: string;
      title: string;
      merchant: string | null;
      amount: string;
      type: string;
      category_group: string;
      sub_category: string;
      account_id: string;
      account_name: string;
      target_account_name: string | null;
      note: string | null;
      debt_id: string | null;
      planner_id: string | null;
      is_included_opening_expense: boolean;
      occurred_at: Date;
    }>(
      `SELECT t.id, t.title, t.merchant, t.amount::text, t.type,
              t.category_group, t.sub_category, t.account_id, a.name AS account_name,
              target.name AS target_account_name, t.note, t.debt_id, t.planner_id,
              (o.included_opening_expense_id = t.id) AS is_included_opening_expense,
              t.occurred_at
       FROM transactions t
       JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
       LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
       LEFT JOIN household_onboarding o ON o.household_id = t.household_id AND o.included_opening_expense_id = t.id
       WHERE ${whereSql}
       ORDER BY t.occurred_at DESC, t.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset],
    );

    const { rows: breakdownRows } = await client.query<{
      sub_category: string;
      type: string;
      transaction_count: number;
      total_amount: string;
    }>(
      `SELECT t.sub_category, t.type, count(*)::int AS transaction_count,
              COALESCE(sum(t.amount), 0)::text AS total_amount
       FROM transactions t
       JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
       LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
       WHERE ${whereSql}
       GROUP BY t.sub_category, t.type
       ORDER BY sum(t.amount) DESC, t.sub_category ASC
       LIMIT 30`,
      values,
    );

    const totalMatchedCount = summary?.total_count ?? 0;
    return {
      statusLabel: CHAT_TOOL_STATUS_LABELS.search_transactions,
      link: {
        label: "Lihat Transaksi",
        href: CHAT_ALLOWED_ROUTES.transactions,
      },
      dataFetchedAt: now.toISOString(),
      usedLedgerData: true,
      data: {
        periodRangeLabel,
        page: args.page,
        pageSize,
        totalMatchedCount,
        hasMore: offset + items.length < totalMatchedCount,
        totalIncome: Number(summary?.total_income ?? 0),
        totalExpense: Number(summary?.total_expense ?? 0),
        totalTransfer: Number(summary?.total_transfer ?? 0),
        subCategoryBreakdown: breakdownRows.map((row) => ({
          subCategory: row.sub_category,
          type: row.type,
          transactionCount: row.transaction_count,
          totalAmount: Number(row.total_amount),
        })),
        items: items.map((row) => ({
          id: row.id,
          title: row.title,
          merchant: row.merchant ?? undefined,
          amount: Number(row.amount),
          type: row.type,
          categoryGroup: row.category_group,
          subCategory: row.sub_category,
          accountId: row.account_id,
          accountName: row.account_name,
          targetAccountName: row.target_account_name ?? undefined,
          note: row.note ?? undefined,
          isLinkedDebt: Boolean(row.debt_id),
          isLinkedPlanner: Boolean(row.planner_id),
          isIncludedOpeningExpense: row.is_included_opening_expense,
          date: formatIsoDate(row.occurred_at),
        })),
      },
    };
  } finally {
    client.release();
  }
}

export async function executeChatTool(
  name: string,
  rawArgs: unknown,
  context: ChatToolContext,
): Promise<ChatToolResult> {
  const now = context.now ?? new Date();
  const { pool, member } = context;

  switch (name) {
    case "get_household_overview": {
      const { period } = overviewArgsSchema.parse(rawArgs ?? {});
      const [summary, settings] = await Promise.all([
        queryDashboardSummary(
          pool,
          member.householdId,
          member.userId,
          period,
          now,
        ),
        readHouseholdSettings(pool, member.householdId, member.userId),
      ]);
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_household_overview,
        link: { label: "Buka Home", href: CHAT_ALLOWED_ROUTES.home },
        dataFetchedAt: now.toISOString(),
        usedLedgerData: true,
        data: {
          householdName: settings?.householdName,
          cutoffDay: settings?.cutoffDay ?? 1,
          period: summary.period,
          periodLabel: summary.periodLabel,
          totalIncome: summary.totalIncome,
          totalExpense: summary.totalExpense,
          netCashflow: summary.netCashflow,
          surplusPercent: summary.surplusPercent,
          totalAssets: summary.totalAssets,
          categories: summary.categories,
          recentCount: summary.recentTransactions.length,
        },
      };
    }
    case "search_transactions":
      return runSearchTransactions(context, rawArgs, now);
    case "get_monthly_budget": {
      const { monthsBack } = budgetArgsSchema.parse(rawArgs ?? {});
      const client = await pool.connect();
      try {
        await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const bounds = await resolvePaydayPeriod(
          client,
          member.householdId,
          now,
          monthsBack,
        );
        const budget = await queryHouseholdMonthlyBudget(
          client,
          member.householdId,
          now,
          bounds,
        );
        await client.query("COMMIT");
        return {
          statusLabel: CHAT_TOOL_STATUS_LABELS.get_monthly_budget,
          link: { label: "Buka Budget", href: CHAT_ALLOWED_ROUTES.budget },
          dataFetchedAt: now.toISOString(),
          usedLedgerData: true,
          data: {
            monthsBack,
            cutoffDay: bounds.cutoffDay,
            startsAt: formatIsoDate(bounds.startsAt),
            endsAtExclusive: formatIsoDate(bounds.endsAt),
            ...budget,
          },
        };
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    }
    case "get_planner_overview": {
      const planner = await readHouseholdPlannerOverview(
        pool,
        member.householdId,
        now,
      );
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_planner_overview,
        link: { label: "Buka Planner", href: CHAT_ALLOWED_ROUTES.planner },
        dataFetchedAt: now.toISOString(),
        usedLedgerData: true,
        data: {
          ...planner,
          planners: planner.planners.map((item) => {
            const remainingAmount = Math.max(
              0,
              item.targetAmount - item.currentAmount,
            );
            return {
              ...item,
              remainingAmount,
              progressPercent:
                item.targetAmount > 0
                  ? Math.round((item.currentAmount / item.targetAmount) * 100)
                  : 0,
              requiredMonthlyDeposit: Math.ceil(
                remainingAmount / Math.max(1, item.monthsRemaining),
              ),
            };
          }),
        },
      };
    }
    case "get_debt_overview": {
      const debts = await readHouseholdDebtOverview(
        pool,
        member.householdId,
        now,
      );
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_debt_overview,
        link: { label: "Buka Cicilan", href: CHAT_ALLOWED_ROUTES.debts },
        dataFetchedAt: now.toISOString(),
        usedLedgerData: true,
        data: { ...debts },
      };
    }
    case "get_asset_overview": {
      const assets = await readAssetOverview(pool, member.householdId);
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_asset_overview,
        link: { label: "Buka Aset", href: CHAT_ALLOWED_ROUTES.assets },
        dataFetchedAt: now.toISOString(),
        usedLedgerData: true,
        data: { ...assets },
      };
    }
    case "get_analytics_report": {
      const { period, offset, periodsCount } = analyticsArgsSchema.parse(
        rawArgs ?? {},
      );
      const reports = await Promise.all(
        Array.from({ length: periodsCount }, (_, idx) =>
          readHouseholdAnalyticsReport(
            pool,
            member.householdId,
            period,
            offset - idx,
            now,
          ),
        ),
      );
      const nonZeroPeriods = reports.filter(
        (r) => r.totalIncome > 0 || r.totalExpense > 0,
      ).length;
      const avgIncome = Math.round(
        reports.reduce((s, r) => s + r.totalIncome, 0) / reports.length,
      );
      const avgExpense = Math.round(
        reports.reduce((s, r) => s + r.totalExpense, 0) / reports.length,
      );
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_analytics_report,
        link: { label: "Lihat Analytics", href: CHAT_ALLOWED_ROUTES.analytics },
        dataFetchedAt: now.toISOString(),
        usedLedgerData: true,
        data: {
          currentReport: reports[0],
          periodsAnalyzed: reports.length,
          activePeriodsWithData: nonZeroPeriods,
          hasEnoughTrendData: nonZeroPeriods >= 2,
          averageIncome: avgIncome,
          averageExpense: avgExpense,
          averageSurplus: avgIncome - avgExpense,
          periodSummaries: reports.map((r) => ({
            periodTitle: r.periodTitle,
            totalIncome: r.totalIncome,
            totalExpense: r.totalExpense,
            netCashflow: r.netCashflow,
          })),
        },
      };
    }
    case "run_financial_simulation":
      return runSimulation(rawArgs);
    case "get_app_guide": {
      const { topic } = guideArgsSchema.parse(rawArgs ?? {});
      const q = (topic ?? "").toLowerCase();
      const matched =
        APP_GUIDE_TOPICS.find((t) => t.keywords.some((kw) => q.includes(kw))) ??
        APP_GUIDE_TOPICS[0];
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.get_app_guide,
        link: matched.link,
        usedLedgerData: false,
        data: {
          topic: matched.key,
          guide: matched.answer,
          allTopics: APP_GUIDE_TOPICS.map((t) => ({
            topic: t.key,
            guide: t.answer,
          })),
        },
      };
    }
    case "prepare_create_transaction_draft":
    case "prepare_update_transaction_draft":
    case "prepare_delete_transaction_draft": {
      const result = await executeChatDraftTool(name, rawArgs, context, now);
      if (!result) throw new Error(`Fungsi tidak dikenali: ${name}`);
      return result;
    }
    default:
      throw new Error(`Fungsi tidak dikenali: ${name}`);
  }
}
