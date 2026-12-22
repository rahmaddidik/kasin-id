import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { readHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  PlannerDepositFormData,
  PlannerFormData,
} from "@/schemas/budget.schema";
import type {
  PlannerIconKey,
  PlannerItem,
  PlannerOverviewResponse,
  Transaction,
} from "@/types/domain";
import {
  addMonths,
  diffMonthsFromTargetLabel,
  formatIsoDate,
  formatShortMonthYear,
  resolveTransactionDateLabels,
} from "@/utils/dateFormat";

interface PlannerRow {
  id: string;
  name: string;
  description: string;
  icon_key: PlannerIconKey;
  current_amount: string;
  target_amount: string;
  target_date: Date | string;
  note: string | null;
}

interface AccountLockRow {
  id: string;
  name: string;
  balance: string;
}

const computeTargetDateIso = (monthsRemaining: number, now: Date): string =>
  formatIsoDate(addMonths(now, Math.max(1, Math.round(monthsRemaining))));

const mapPlannerRow = (row: PlannerRow, now: Date): PlannerItem => {
  const targetDate =
    row.target_date instanceof Date
      ? row.target_date
      : new Date(`${row.target_date}T12:00:00+07:00`);
  const targetMonthLabel = formatShortMonthYear(targetDate);
  const monthsRemaining = Math.max(
    1,
    diffMonthsFromTargetLabel(targetMonthLabel, now) ?? 1,
  );

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    iconKey: row.icon_key,
    currentAmount: Number(row.current_amount),
    targetAmount: Number(row.target_amount),
    targetMonthLabel,
    monthsRemaining,
    note: row.note ?? undefined,
  };
};

export async function readHouseholdPlannerOverview(
  pool: Pool,
  householdId: string,
  now = new Date(),
): Promise<PlannerOverviewResponse> {
  const [{ rows }, monthly] = await Promise.all([
    pool.query<PlannerRow>(
      `SELECT id, name, description, icon_key, current_amount::text,
              target_amount::text, target_date, note
       FROM planners
       WHERE household_id = $1 AND status <> 'archived'
       ORDER BY created_at ASC, id ASC`,
      [householdId],
    ),
    readHouseholdMonthlyBudget(pool, householdId, now),
  ]);

  const planners = rows.map((row) => mapPlannerRow(row, now));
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

export async function depositHouseholdPlanner(
  pool: Pool,
  householdId: string,
  userId: string,
  plannerId: string,
  payload: PlannerDepositFormData,
  now = new Date(),
): Promise<{ planner: PlannerItem; transaction: Transaction }> {
  if (
    !isValidUuid(plannerId) ||
    !isValidUuid(payload.sourceAccountId) ||
    !isValidUuid(payload.targetAccountId)
  ) {
    throw new LedgerError(404, "Target planner atau rekening tidak ditemukan.");
  }
  if (payload.sourceAccountId === payload.targetAccountId) {
    throw new LedgerError(
      400,
      "Rekening sumber dan tujuan saving harus berbeda.",
    );
  }

  const amount = Math.round(payload.amount);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [plannerRow],
    } = await client.query<PlannerRow>(
      `SELECT id, name, description, icon_key, current_amount::text,
              target_amount::text, target_date, note
       FROM planners
       WHERE household_id = $1 AND id = $2 AND status <> 'archived'
       FOR UPDATE`,
      [householdId, plannerId],
    );
    if (!plannerRow) {
      throw new LedgerError(404, "Target planner tidak ditemukan.");
    }

    const { rows: accountRows } = await client.query<AccountLockRow>(
      `SELECT id, name, balance::text
       FROM accounts
       WHERE household_id = $1
         AND id = ANY($2::uuid[])
         AND archived_at IS NULL
       ORDER BY id ASC
       FOR UPDATE`,
      [householdId, [payload.sourceAccountId, payload.targetAccountId]],
    );

    const source = accountRows.find(
      (acc) => acc.id === payload.sourceAccountId,
    );
    const target = accountRows.find(
      (acc) => acc.id === payload.targetAccountId,
    );
    if (!source || !target) {
      throw new LedgerError(
        404,
        "Target planner atau rekening tidak ditemukan.",
      );
    }
    if (Number(source.balance) < amount) {
      throw new LedgerError(400, `Saldo ${source.name} tidak mencukupi.`);
    }

    await client.query(
      `UPDATE accounts SET balance = balance - $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, source.id, amount],
    );
    await client.query(
      `UPDATE accounts SET balance = balance + $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, target.id, amount],
    );

    const {
      rows: [updatedPlanner],
    } = await client.query<PlannerRow>(
      `UPDATE planners
       SET current_amount = current_amount + $3,
           status = CASE
             WHEN current_amount + $3 >= target_amount THEN 'completed'::planner_status
             ELSE 'active'::planner_status
           END,
           updated_at = now()
       WHERE household_id = $1 AND id = $2
       RETURNING id, name, description, icon_key, current_amount::text,
                 target_amount::text, target_date, note`,
      [householdId, plannerId, amount],
    );

    const txId = randomUUID();
    const title = `Setor Planner · ${plannerRow.name}`;
    const note = `Alokasi budget Saving ke target ${plannerRow.name}`;
    const occurredIso = now.toISOString();

    await client.query(
      `INSERT INTO transactions (
         id, household_id, created_by_user_id, type, category_group,
         sub_category, title, merchant, amount, account_id,
         target_account_id, planner_id, source, occurred_at, note
       )
       VALUES ($1, $2, $3, 'transfer', 'saving', 'Target Planner', $4, $5, $6, $7, $8, $9, 'manual', $10, $11)`,
      [
        txId,
        householdId,
        userId,
        title,
        target.name,
        amount,
        source.id,
        target.id,
        plannerId,
        occurredIso,
        note,
      ],
    );

    await client.query("COMMIT");
    return {
      planner: mapPlannerRow(updatedPlanner, now),
      transaction: {
        id: txId,
        title,
        merchant: target.name,
        amount,
        type: "transfer",
        categoryGroup: "saving",
        subCategory: "Target Planner",
        accountId: source.id,
        accountName: source.name,
        targetAccountId: target.id,
        targetAccountName: target.name,
        source: "manual",
        occurredAt: occurredIso,
        note,
        ...resolveTransactionDateLabels(occurredIso, now),
      },
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
