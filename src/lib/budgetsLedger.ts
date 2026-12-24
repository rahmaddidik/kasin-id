import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import { isPeriodBeforeFirstDue } from "@/lib/debtCycles";
import {
  ensurePaydayPeriod,
  formatHouseholdPeriodLabel,
  type HouseholdPeriodBounds,
  resolveHouseholdPeriod,
  resolvePaydayPeriod,
} from "@/lib/householdPeriods";
import { LedgerError } from "@/lib/ledgerErrors";
import type { BudgetConfigureFormData } from "@/schemas/budget.schema";
import type {
  BudgetMonthlyResponse,
  CategoryBudgetDetail,
  CategoryGroupKey,
  SubCategoryBudgetItem,
  TransactionType,
} from "@/types/domain";

interface PeriodTxRow {
  type: TransactionType;
  category_group: CategoryGroupKey;
  sub_category: string;
  amount: string;
}

async function readAutomaticDebtLimit(
  client: Pool | PoolClient,
  householdId: string,
  period: HouseholdPeriodBounds,
  now: Date,
): Promise<number> {
  const { rows } = await client.query<{
    monthly_installment: string;
    due_day: number;
    first_due_month: string | null;
    paid_amount: string | null;
  }>(
    `SELECT d.monthly_installment::text, d.due_day, d.first_due_month, p.amount::text AS paid_amount
     FROM debts d
     LEFT JOIN debt_payments p ON p.household_id = d.household_id AND p.debt_id = d.id
       AND p.paid_at <= $5
       AND (p.budget_period_id = $2 OR (p.budget_period_id IS NULL AND p.paid_at >= $3 AND p.paid_at < $4))
     WHERE d.household_id = $1 AND d.auto_sync_budget AND d.created_at <= $5
       AND d.created_at < $4 AND (d.status = 'active' OR p.id IS NOT NULL)`,
    [householdId, period.periodId, period.startsAt, period.endsAt, now],
  );
  return rows.reduce((sum, row) => {
    if (row.paid_amount !== null) return sum + Number(row.paid_amount);
    if (isPeriodBeforeFirstDue(row, period)) return sum;
    return sum + Number(row.monthly_installment);
  }, 0);
}

export async function readHouseholdMonthlyBudget(
  pool: Pool,
  householdId: string,
  now = new Date(),
): Promise<BudgetMonthlyResponse> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const budget = await queryHouseholdMonthlyBudget(client, householdId, now);
    await client.query("COMMIT");
    return budget;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function queryHouseholdMonthlyBudget(
  client: PoolClient,
  householdId: string,
  now = new Date(),
  periodBounds?: HouseholdPeriodBounds,
): Promise<BudgetMonthlyResponse> {
  const period =
    periodBounds ?? (await resolvePaydayPeriod(client, householdId, now));
  const debtPeriod = await resolveHouseholdPeriod(client, householdId, now);

  const limitRows = period.periodId
    ? (
        await client.query<{
          category_group: CategoryGroupKey;
          limit_amount: string;
        }>(
          `SELECT category_group, limit_amount::text
           FROM monthly_budgets
           WHERE period_id = $1`,
          [period.periodId],
        )
      ).rows
    : [];

  const limitMap = new Map<CategoryGroupKey, number>(
    limitRows.map((row) => [row.category_group, Number(row.limit_amount)]),
  );

  const automaticDebtLimit = await readAutomaticDebtLimit(
    client,
    householdId,
    debtPeriod,
    now,
  );

  const { rows: txRows } = await client.query<PeriodTxRow>(
    `SELECT t.type, t.category_group, t.sub_category, t.amount::text
     FROM transactions t
     LEFT JOIN debt_payments p ON p.household_id = t.household_id AND p.transaction_id = t.id
     WHERE t.household_id = $1 AND t.occurred_at <= $4::timestamptz
       AND (p.budget_period_id = $5 OR (p.budget_period_id IS NULL
         AND t.occurred_at >= $2::timestamptz AND t.occurred_at < $3::timestamptz))`,
    [householdId, period.startsAt, period.endsAt, now, debtPeriod.periodId],
  );

  const txIncome = txRows
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const monthlyIncome = txIncome;

  const categories: CategoryBudgetDetail[] = CATEGORY_GROUP_KEYS.map((key) => {
    const matching = txRows.filter((tx) =>
      key === "saving"
        ? tx.type === "transfer" && tx.category_group === "saving"
        : tx.type === "expense" && tx.category_group === key,
    );

    const spent = matching.reduce((sum, tx) => sum + Number(tx.amount), 0);
    const limit = Math.max(
      limitMap.get(key) ?? 0,
      key === "cicilan" ? automaticDebtLimit : 0,
    );
    const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;

    const subMap = new Map<string, number>();
    for (const tx of matching) {
      subMap.set(
        tx.sub_category,
        (subMap.get(tx.sub_category) ?? 0) + Number(tx.amount),
      );
    }

    const subCategories: SubCategoryBudgetItem[] = Array.from(subMap.entries())
      .filter(([, subSpent]) => subSpent > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, subSpent]) => ({
        name,
        spent: subSpent,
        limit: 0,
      }));

    return {
      key,
      label: CATEGORY_GROUPS[key].label,
      code: CATEGORY_GROUPS[key].code,
      spent,
      limit,
      percentage,
      subCategories,
      automaticLimit: key === "cicilan" ? automaticDebtLimit : undefined,
    };
  });

  const totalRealized = categories.reduce((sum, item) => sum + item.spent, 0);
  const configuredTotal = period.periodId
    ? (
        await client.query<{ budget_total_limit: string | null }>(
          "SELECT budget_total_limit::text FROM household_periods WHERE id = $1",
          [period.periodId],
        )
      ).rows[0]?.budget_total_limit
    : null;
  const totalLimit =
    configuredTotal == null
      ? categories.reduce((sum, item) => sum + item.limit, 0)
      : Number(configuredTotal);
  const realizedPercent =
    totalLimit > 0 ? Math.round((totalRealized / totalLimit) * 100) : 0;
  const unallocatedIncome = monthlyIncome - totalLimit;

  const remainingDays = Math.max(
    1,
    Math.ceil((period.endsAt.getTime() - now.getTime()) / 86_400_000),
  );
  const nonSavingLimit = categories
    .filter((item) => item.key !== "saving")
    .reduce((sum, item) => sum + item.limit, 0);
  const nonSavingSpent = categories
    .filter((item) => item.key !== "saving")
    .reduce((sum, item) => sum + item.spent, 0);
  const safeDailyLimit = Math.max(
    Math.round((nonSavingLimit - nonSavingSpent) / remainingDays),
    0,
  );

  return {
    periodLabel: formatHouseholdPeriodLabel(
      period.startsAt,
      period.endsAt,
      period.timezone,
    ),
    totalRealized,
    totalLimit,
    realizedPercent,
    monthlyIncome,
    unallocatedIncome,
    remainingDays,
    safeDailyLimit,
    categories,
  };
}

export async function configureHouseholdMonthlyBudget(
  pool: Pool,
  householdId: string,
  payload: BudgetConfigureFormData,
  now = new Date(),
): Promise<BudgetMonthlyResponse> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const period = await ensurePaydayPeriod(client, householdId, now);
    const debtPeriod = await resolveHouseholdPeriod(client, householdId, now);

    const automaticDebtLimit = await readAutomaticDebtLimit(
      client,
      householdId,
      debtPeriod,
      now,
    );
    if (payload.cicilan < automaticDebtLimit) {
      throw new LedgerError(
        400,
        "Budget Cicilan tidak boleh kurang dari total angsuran otomatis.",
      );
    }

    if (payload.totalLimit !== undefined) {
      await client.query(
        "UPDATE household_periods SET budget_total_limit = $2 WHERE id = $1",
        [period.periodId, Math.round(payload.totalLimit)],
      );
    }

    for (const key of CATEGORY_GROUP_KEYS) {
      await client.query(
        `INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (period_id, category_group)
         DO UPDATE SET limit_amount = EXCLUDED.limit_amount, updated_at = now()`,
        [randomUUID(), period.periodId, key, Math.round(payload[key])],
      );
    }

    await client.query("COMMIT");
    return readHouseholdMonthlyBudget(pool, householdId, now);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
