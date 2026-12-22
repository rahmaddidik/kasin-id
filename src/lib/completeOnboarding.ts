import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { ONBOARDING_BUDGET_KEYS } from "@/constants/onboarding";
import { readOnboardingContext } from "@/lib/onboarding";
import {
  type OnboardingCommand,
  type OnboardingRequest,
  onboardingDraftSchema,
  onboardingStepSchema,
} from "@/schemas/onboarding.schema";
import type { OnboardingResult } from "@/types/onboarding";
import { formatRupiah } from "@/utils/formatCurrency";
import { onboardingBudgetTotal, onboardingDate } from "@/utils/onboarding";

type CompletionRequest = Omit<OnboardingRequest, "command"> & {
  command: Extract<OnboardingCommand, { action: "complete" }>;
};

interface CompletionRow {
  revision: number;
  next_step: string;
  draft_data: unknown;
  completed_at: Date | null;
  timezone: string;
  cutoff_day: number;
}

interface Period {
  id: string;
  starts_at: Date;
  ends_at: Date;
}

async function resolveCurrentPeriod(
  client: PoolClient,
  householdId: string,
  row: CompletionRow,
  now: Date,
) {
  const {
    rows: [period],
  } = await client.query<Period>(
    `SELECT id, starts_at, ends_at FROM household_periods
     WHERE household_id = $1 AND starts_at <= $2 AND $2 < ends_at`,
    [householdId, now],
  );
  if (period) return { period, exists: true };

  const {
    rows: [boundaries],
  } = await client.query<Pick<Period, "starts_at" | "ends_at">>(
    `
      WITH local_month AS (
        SELECT date_trunc('month', $2::timestamptz AT TIME ZONE $3) AS starts
      ), cutoffs AS (
        SELECT (
          month_start + (least($4::int, extract(day FROM month_start + interval '1 month - 1 day')::int) - 1) * interval '1 day'
        ) AT TIME ZONE $3 AS boundary
        FROM local_month
        CROSS JOIN generate_series(starts - interval '1 month', starts + interval '1 month', interval '1 month') AS m(month_start)
      )
      SELECT greatest(
               max(boundary) FILTER (WHERE boundary <= $2),
               (SELECT max(ends_at) FROM household_periods WHERE household_id = $1 AND ends_at <= $2)
             ) AS starts_at,
             least(
               min(boundary) FILTER (WHERE boundary > $2),
               (SELECT min(starts_at) FROM household_periods WHERE household_id = $1 AND starts_at > $2)
             ) AS ends_at
      FROM cutoffs
    `,
    [householdId, now, row.timezone, row.cutoff_day],
  );
  if (!boundaries?.starts_at || !boundaries.ends_at) {
    throw new Error("Could not resolve the current household period");
  }
  return { period: { id: randomUUID(), ...boundaries }, exists: false };
}

export async function completeOnboarding(
  pool: Pool,
  identity: { userId: string; activeHouseholdId?: string },
  request: CompletionRequest,
  now = new Date(),
): Promise<OnboardingResult> {
  const context = await readOnboardingContext(pool, identity);
  if (
    context?.householdId !== request.householdId ||
    context.role !== "owner"
  ) {
    return { status: "redirect" };
  }

  const { householdId } = request;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [row],
    } = await client.query<CompletionRow>(
      `SELECT o.revision, o.next_step, o.draft_data, o.completed_at, h.timezone, h.cutoff_day
       FROM households h JOIN household_onboarding o ON o.household_id = h.id
       JOIN household_members m ON m.household_id = h.id
       WHERE h.id = $1 AND m.user_id = $2 AND m.role = 'owner'
       FOR UPDATE OF h, o FOR SHARE OF m`,
      [householdId, identity.userId],
    );
    const rollback = async (result: OnboardingResult) => {
      await client.query("ROLLBACK");
      return result;
    };
    if (!row) return await rollback({ status: "redirect" });
    if (row.completed_at) return await rollback({ status: "completed" });
    if (row.next_step !== "invite" || row.revision !== request.revision) {
      return await rollback({
        status: "conflict",
        progress: {
          step: onboardingStepSchema.parse(row.next_step),
          revision: row.revision,
          timezone: row.timezone,
          draft: onboardingDraftSchema.parse(row.draft_data),
        },
      });
    }

    const { asset, expense, income, budget } = onboardingDraftSchema.parse(
      row.draft_data,
    );
    if (!asset) {
      return await rollback({
        status: "error",
        message: "Tambahkan aset utama sebelum menyelesaikan pengaturan.",
      });
    }

    const email = request.command.values.email.toLowerCase();
    const deducted = expense?.includedInBalance ? 0 : (expense?.amount ?? 0);
    const opening =
      asset.balance + (expense?.includedInBalance ? expense.amount : 0);
    const balance = asset.balance - deducted;
    if (balance < 0) {
      return await rollback({
        status: "error",
        message:
          "Pengeluaran melebihi saldo aset utama. Kembali untuk mengoreksinya.",
      });
    }
    if (
      expense &&
      (expense.date > onboardingDate(now, row.timezone) ||
        (expense.includedInBalance &&
          expense.date >
            onboardingDate(new Date(asset.reportedAt), row.timezone)))
    ) {
      return await rollback({
        status: "error",
        message: "Kembali untuk menyesuaikan tanggal pengeluaran pertama.",
      });
    }
    if (budget && income && onboardingBudgetTotal(budget.limits) > income) {
      return await rollback({
        status: "error",
        message: `Melebihi pendapatan ${formatRupiah(onboardingBudgetTotal(budget.limits) - income)}. Kembali untuk menyesuaikan budget.`,
      });
    }
    const { period, exists } = await resolveCurrentPeriod(
      client,
      householdId,
      row,
      now,
    );
    if (budget?.reviewedAt && new Date(budget.reviewedAt) < period.starts_at) {
      return await rollback({
        status: "error",
        message:
          "Periode budget sudah berganti. Kembali ke langkah Budget untuk meninjau alokasinya.",
      });
    }

    const accountId = randomUUID();
    const expenseId = expense ? randomUUID() : null;
    const shortCode = (
      asset.name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 4) || "AST"
    ).padEnd(2, "0");
    await client.query(
      `INSERT INTO accounts (id, household_id, name, kind, short_code, reported_opening_balance, reported_opening_at, opening_balance, balance)
       VALUES ($1, $2, $3, 'other', $4, $5, $6, 0, $7)`,
      [
        accountId,
        householdId,
        asset.name,
        shortCode,
        asset.balance,
        asset.reportedAt,
        balance,
      ],
    );
    if (opening > 0) {
      await client.query(
        `INSERT INTO transactions (id, household_id, created_by_user_id, type, category_group, sub_category, title, merchant, amount, account_id, source, occurred_at, note)
         VALUES ($1, $2, $3, 'income', 'saving', 'Saldo Awal', $4, $5, $6, $7, 'manual', $8, 'Saldo awal onboarding')`,
        [
          randomUUID(),
          householdId,
          identity.userId,
          `Saldo Awal · ${asset.name}`,
          asset.name,
          opening,
          accountId,
          asset.reportedAt,
        ],
      );
    }
    if (expense) {
      const category = CATEGORY_GROUPS[expense.categoryGroup].label;
      await client.query(
        `INSERT INTO transactions (id, household_id, created_by_user_id, type, category_group, sub_category, title, amount, account_id, occurred_at)
         VALUES ($1, $2, $3, 'expense', $4, $5, $6, $7, $8, $9::date::timestamp AT TIME ZONE $10)`,
        [
          expenseId,
          householdId,
          identity.userId,
          expense.categoryGroup,
          "Lainnya",
          expense.title || category,
          expense.amount,
          accountId,
          expense.date,
          row.timezone,
        ],
      );
    }
    if (!exists) {
      await client.query(
        "INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone) VALUES ($1, $2, $3, $4, $5)",
        [
          period.id,
          householdId,
          period.starts_at,
          period.ends_at,
          row.timezone,
        ],
      );
    }
    if (budget) {
      for (const category of ONBOARDING_BUDGET_KEYS) {
        await client.query(
          `INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount) VALUES ($1, $2, $3, $4)
           ON CONFLICT (period_id, category_group) DO NOTHING`,
          [randomUUID(), period.id, category, budget.limits[category]],
        );
      }
    }
    if (email) {
      await client.query(
        `INSERT INTO household_invitations (id, household_id, invited_by_user_id, recipient_email, expires_at)
         VALUES ($1, $2, $3, $4, $5::timestamptz + interval '7 days')
         ON CONFLICT (household_id, recipient_email) DO NOTHING`,
        [randomUUID(), householdId, identity.userId, email, now],
      );
    }
    await client.query(
      "UPDATE households SET estimated_monthly_income = $2, updated_at = now() WHERE id = $1",
      [householdId, income ?? null],
    );
    await client.query(
      `UPDATE household_onboarding SET next_step = NULL, draft_data = NULL, completed_at = $2,
       primary_account_id = $3, included_opening_expense_id = NULL, revision = revision + 1, updated_at = now()
       WHERE household_id = $1`,
      [householdId, now, accountId],
    );
    await client.query("COMMIT");
    return { status: "completed" };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
