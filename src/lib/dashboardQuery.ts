import type { Pool } from "pg";
import { queryHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import { resolveHouseholdPeriod } from "@/lib/householdPeriods";
import type {
  DashboardSummaryResponse,
  PeriodScope,
  Transaction,
} from "@/types/domain";
import { resolveTransactionDateLabels } from "@/utils/dateFormat";

type RecentTransaction = Omit<
  Transaction,
  "displayDate" | "displayTime" | "amount"
> & { amount: string };

interface DashboardRow {
  total_income: string;
  total_expense: string;
  total_assets: string;
  privacy_masked: boolean;
  unread_count: string;
  recent: RecentTransaction[];
}

const PERIOD_LABELS: Record<PeriodScope, string> = {
  day: "Net Cashflow · Hari Ini",
  week: "Net Cashflow · 7 Hari Terakhir",
  month: "Net Cashflow · Bulan Ini",
  year: "Net Cashflow · Tahun Ini",
};

export async function queryDashboardSummary(
  pool: Pool,
  householdId: string,
  userId: string,
  period: PeriodScope,
  now = new Date(),
): Promise<DashboardSummaryResponse> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const bounds = await resolveHouseholdPeriod(client, householdId, now);
    const budget = await queryHouseholdMonthlyBudget(
      client,
      householdId,
      now,
      bounds,
    );
    const {
      rows: [row],
    } = await client.query<DashboardRow>(
      `WITH household_clock AS (
       SELECT h.timezone, $4::timestamptz AT TIME ZONE h.timezone AS local_now,
              p.id AS period_id, p.starts_at, p.ends_at
       FROM households h
       LEFT JOIN household_periods p ON p.household_id = h.id
         AND p.starts_at <= $4::timestamptz AND p.ends_at > $4::timestamptz
       WHERE h.id = $1
     ), bounds AS (
       SELECT period_id,
              $5::timestamptz AS month_start,
              $6::timestamptz AS month_end,
              CASE $3
                WHEN 'day' THEN date_trunc('day', local_now) AT TIME ZONE timezone
                WHEN 'week' THEN (date_trunc('day', local_now) - interval '6 days') AT TIME ZONE timezone
                WHEN 'year' THEN date_trunc('year', local_now) AT TIME ZONE timezone
              END AS cashflow_start
       FROM household_clock
     ), cashflow AS (
       SELECT COALESCE(sum(t.amount) FILTER (WHERE t.type = 'income'), 0) AS income,
              COALESCE(sum(t.amount) FILTER (WHERE t.type = 'expense'), 0) AS expense
       FROM bounds b
       JOIN transactions t ON t.household_id = $1
         AND t.occurred_at >= COALESCE(b.cashflow_start, b.month_start)
         AND t.occurred_at <= $4::timestamptz
         AND ($3 <> 'month' OR t.occurred_at < b.month_end)
     ), recent AS (
       SELECT t.id, t.title, COALESCE(t.merchant, '') AS merchant, t.amount::text,
              t.type, t.category_group AS "categoryGroup", t.sub_category AS "subCategory",
              t.account_id AS "accountId", a.name AS "accountName",
              t.target_account_id AS "targetAccountId", target.name AS "targetAccountName",
              t.source, t.occurred_at AS "occurredAt"
       FROM transactions t
       JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
       LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
       WHERE t.household_id = $1 AND t.occurred_at <= $4::timestamptz
       ORDER BY t.occurred_at DESC, t.id DESC LIMIT 10
     )
     SELECT c.income AS total_income, c.expense AS total_expense,
            (SELECT COALESCE(sum(balance), 0) FROM accounts
              WHERE household_id = $1 AND archived_at IS NULL AND include_in_net_worth) AS total_assets,
            (SELECT u.privacy_masked FROM users u WHERE u.id = $2) AS privacy_masked,
            (SELECT count(*) FROM notifications
              WHERE household_id = $1 AND user_id = $2 AND NOT is_read) AS unread_count,
            (SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r."occurredAt" DESC, r.id DESC), '[]') FROM recent r) AS recent
     FROM cashflow c`,
      [householdId, userId, period, now, bounds.startsAt, bounds.endsAt],
    );

    if (!row) throw new Error("Dashboard summary is unavailable");

    const totalIncome = Number(row.total_income);
    const totalExpense = Number(row.total_expense);
    const netCashflow = totalIncome - totalExpense;

    await client.query("COMMIT");
    return {
      period,
      periodLabel: PERIOD_LABELS[period],
      netCashflow,
      surplusPercent:
        totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0,
      totalIncome,
      totalExpense,
      totalAssets: Number(row.total_assets),
      privacyMasked: Boolean(row.privacy_masked),
      aiInsight: "Catat transaksi rutin untuk melihat pola pengeluaranmu.",
      categories: budget.categories.map(
        ({ key, label, spent, limit, percentage }) => ({
          key,
          label,
          spent,
          limit,
          percentage,
        }),
      ),
      recentTransactions: row.recent.map((transaction) => ({
        ...transaction,
        amount: Number(transaction.amount),
        targetAccountId: transaction.targetAccountId ?? undefined,
        targetAccountName: transaction.targetAccountName ?? undefined,
        ...resolveTransactionDateLabels(transaction.occurredAt, now),
      })),
      unreadNotificationCount: Number(row.unread_count),
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
