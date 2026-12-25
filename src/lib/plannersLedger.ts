import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { readHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import {
  depositHouseholdPlanner,
  mapPlannerRow,
  type PlannerRow,
  spendHouseholdPlanner,
} from "@/lib/plannerFlowsLedger";
import type { PlannerFormData } from "@/schemas/budget.schema";
import type { PlannerItem, PlannerOverviewResponse } from "@/types/domain";
import { addMonths, formatIsoDate } from "@/utils/dateFormat";
import {
  type RawPlannerAllocation,
  reconcilePlannerAllocations,
} from "@/utils/plannerAllocations";

export { depositHouseholdPlanner, spendHouseholdPlanner };

interface PlannerAllocationRow {
  planner_id: string;
  account_id: string;
  account_name: string;
  amount: string;
  account_balance: string;
}

const computeTargetDateIso = (monthsRemaining: number, now: Date): string =>
  formatIsoDate(addMonths(now, Math.max(1, Math.round(monthsRemaining))));

export async function readHouseholdPlannerOverview(
  pool: Pool,
  householdId: string,
  now = new Date(),
): Promise<PlannerOverviewResponse> {
  const [{ rows }, { rows: allocationRows }, monthly] = await Promise.all([
    pool.query<PlannerRow>(
      `SELECT id, name, description, icon_key, current_amount::text,
              target_amount::text, target_date, note
       FROM planners
       WHERE household_id = $1 AND status <> 'archived'
       ORDER BY created_at ASC, id ASC`,
      [householdId],
    ),
    pool.query<PlannerAllocationRow>(
      `WITH planner_flows AS (
         SELECT t.planner_id, t.target_account_id AS account_id, SUM(t.amount) AS delta
         FROM transactions t
         WHERE t.household_id = $1
           AND t.planner_id IS NOT NULL
           AND t.type = 'transfer'
           AND t.target_account_id IS NOT NULL
         GROUP BY t.planner_id, t.target_account_id
         UNION ALL
         SELECT t.planner_id, t.account_id, -SUM(t.amount) AS delta
         FROM transactions t
         WHERE t.household_id = $1
           AND t.planner_id IS NOT NULL
           AND t.type = 'expense'
         GROUP BY t.planner_id, t.account_id
       )
       SELECT pf.planner_id, pf.account_id, a.name AS account_name, SUM(pf.delta)::text AS amount, a.balance::text AS account_balance
       FROM planner_flows pf
       JOIN accounts a ON a.household_id = $1 AND a.id = pf.account_id AND a.archived_at IS NULL
       GROUP BY pf.planner_id, pf.account_id, a.name, a.balance
       HAVING SUM(pf.delta) > 0
       ORDER BY SUM(pf.delta) DESC, a.name ASC`,
      [householdId],
    ),
    readHouseholdMonthlyBudget(pool, householdId, now),
  ]);

  const rawAllocationsByPlanner = new Map<string, RawPlannerAllocation[]>();
  for (const row of allocationRows) {
    const existing = rawAllocationsByPlanner.get(row.planner_id) ?? [];
    existing.push({
      accountId: row.account_id,
      accountName: row.account_name,
      netAmount: Number(row.amount),
      accountBalance: Number(row.account_balance),
    });
    rawAllocationsByPlanner.set(row.planner_id, existing);
  }

  const planners = rows.map((row) =>
    mapPlannerRow(
      row,
      now,
      reconcilePlannerAllocations(
        Number(row.current_amount),
        rawAllocationsByPlanner.get(row.id) ?? [],
      ),
    ),
  );
  const totalCollected = planners.reduce(
    (sum, item) => sum + item.currentAmount,
    0,
  );
  const totalTarget = planners.reduce(
    (sum, item) => sum + item.targetAmount,
    0,
  );
  const overallPercent =
    totalTarget > 0 ? Math.round((totalCollected / totalTarget) * 100) : 0;

  const savingCat = monthly.categories.find((item) => item.key === "saving");
  const savingRealized = savingCat?.spent ?? 0;
  const savingLimit = savingCat?.limit ?? 0;
  const savingAvailableQuota = Math.max(savingLimit - savingRealized, 0);

  return {
    totalCollected,
    totalTarget,
    overallPercent,
    savingRealized,
    savingLimit,
    savingAvailableQuota,
    planners,
  };
}

export async function createHouseholdPlanner(
  pool: Pool,
  householdId: string,
  payload: PlannerFormData,
  now = new Date(),
): Promise<PlannerItem> {
  const targetDate = computeTargetDateIso(payload.monthsRemaining, now);
  const {
    rows: [row],
  } = await pool.query<PlannerRow>(
    `INSERT INTO planners (
       id, household_id, name, description, icon_key,
       current_amount, target_amount, target_date, note, status
     )
     VALUES ($1, $2, $3, $4, $5, 0, $6, $7::date, $8, 'active')
     RETURNING id, name, description, icon_key, current_amount::text,
               target_amount::text, target_date, note`,
    [
      randomUUID(),
      householdId,
      payload.name.trim(),
      payload.description.trim(),
      payload.iconKey,
      Math.round(payload.targetAmount),
      targetDate,
      payload.note?.trim() || null,
    ],
  );
  return mapPlannerRow(row, now);
}

export async function updateHouseholdPlanner(
  pool: Pool,
  householdId: string,
  plannerId: string,
  payload: PlannerFormData,
  now = new Date(),
): Promise<PlannerItem> {
  if (!isValidUuid(plannerId)) {
    throw new LedgerError(404, "Target planner tidak ditemukan.");
  }

  const targetDate = computeTargetDateIso(payload.monthsRemaining, now);
  const targetAmount = Math.round(payload.targetAmount);
  const {
    rows: [row],
  } = await pool.query<PlannerRow>(
    `UPDATE planners
     SET name = $3,
         description = $4,
         icon_key = $5,
         target_amount = $6,
         target_date = $7::date,
         note = $8,
         status = CASE
           WHEN current_amount >= $6 THEN 'completed'::planner_status
           ELSE 'active'::planner_status
         END,
         updated_at = now()
     WHERE household_id = $1 AND id = $2 AND status <> 'archived'
     RETURNING id, name, description, icon_key, current_amount::text,
               target_amount::text, target_date, note`,
    [
      householdId,
      plannerId,
      payload.name.trim(),
      payload.description.trim(),
      payload.iconKey,
      targetAmount,
      targetDate,
      payload.note?.trim() || null,
    ],
  );

  if (!row) {
    throw new LedgerError(404, "Target planner tidak ditemukan.");
  }
  return mapPlannerRow(row, now);
}

export async function archiveHouseholdPlanner(
  pool: Pool,
  householdId: string,
  plannerId: string,
): Promise<void> {
  if (!isValidUuid(plannerId)) {
    throw new LedgerError(404, "Target planner tidak ditemukan.");
  }

  const { rowCount } = await pool.query(
    `UPDATE planners
     SET status = 'archived', updated_at = now()
     WHERE household_id = $1 AND id = $2 AND status <> 'archived'`,
    [householdId, plannerId],
  );
  if (!rowCount) {
    throw new LedgerError(404, "Target planner tidak ditemukan.");
  }
}
