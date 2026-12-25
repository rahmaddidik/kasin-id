import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  PlannerDepositFormData,
  PlannerUseFormData,
} from "@/schemas/budget.schema";
import type {
  PlannerAccountAllocation,
  PlannerIconKey,
  PlannerItem,
  Transaction,
} from "@/types/domain";
import {
  diffMonthsFromTargetLabel,
  formatShortMonthYear,
  resolveTransactionDateLabels,
} from "@/utils/dateFormat";

export interface PlannerRow {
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

export const mapPlannerRow = (
  row: PlannerRow,
  now: Date,
  accountAllocations?: PlannerAccountAllocation[],
): PlannerItem => {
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
    accountAllocations:
      accountAllocations && accountAllocations.length > 0
        ? accountAllocations
        : undefined,
  };
};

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
        plannerId,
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

export async function spendHouseholdPlanner(
  pool: Pool,
  householdId: string,
  userId: string,
  plannerId: string,
  payload: PlannerUseFormData,
  now = new Date(),
): Promise<{ planner: PlannerItem; transaction: Transaction }> {
  if (!isValidUuid(plannerId) || !isValidUuid(payload.accountId)) {
    throw new LedgerError(404, "Target planner atau rekening tidak ditemukan.");
  }

  const occurredDate = new Date(payload.occurredAt);
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal penggunaan tidak valid.");
  }
  if (occurredDate.getTime() > now.getTime()) {
    throw new LedgerError(400, "Tanggal penggunaan tidak boleh di masa depan.");
  }

  const amount = Math.round(payload.amount);
  if (amount <= 0) {
    throw new LedgerError(400, "Nominal penggunaan tidak valid.");
  }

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

    const currentAmount = Number(plannerRow.current_amount);
    if (currentAmount < amount) {
      throw new LedgerError(
        400,
        "Dana terkumpul pada planner tidak mencukupi.",
      );
    }

    const {
      rows: [account],
    } = await client.query<AccountLockRow>(
      `SELECT id, name, balance::text
       FROM accounts
       WHERE household_id = $1 AND id = $2 AND archived_at IS NULL
       FOR UPDATE`,
      [householdId, payload.accountId],
    );
    if (!account) {
      throw new LedgerError(404, "Rekening tidak ditemukan.");
    }
    if (Number(account.balance) < amount) {
      throw new LedgerError(400, `Saldo ${account.name} tidak mencukupi.`);
    }

    await client.query(
      `UPDATE accounts SET balance = balance - $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, account.id, amount],
    );

    const nextCurrentAmount = currentAmount - amount;
    const nextStatus =
      payload.archiveAfterUse && nextCurrentAmount === 0
        ? "archived"
        : nextCurrentAmount >= Number(plannerRow.target_amount)
          ? "completed"
          : "active";

    const {
      rows: [updatedPlanner],
    } = await client.query<PlannerRow>(
      `UPDATE planners
       SET current_amount = $3,
           status = $4::planner_status,
           updated_at = now()
       WHERE household_id = $1 AND id = $2
       RETURNING id, name, description, icon_key, current_amount::text,
                 target_amount::text, target_date, note`,
      [householdId, plannerId, nextCurrentAmount, nextStatus],
    );

    const txId = randomUUID();
    const trimmedNote = payload.note?.trim();
    const title = trimmedNote || `Pakai Planner · ${plannerRow.name}`;
    const note = trimmedNote
      ? `Dana Planner ${plannerRow.name} · ${trimmedNote}`
      : `Penggunaan dana target ${plannerRow.name} (di luar budget bulanan)`;
    const occurredIso = occurredDate.toISOString();

    await client.query(
      `INSERT INTO transactions (
         id, household_id, created_by_user_id, type, category_group,
         sub_category, title, merchant, amount, account_id,
         planner_id, source, occurred_at, note
       )
       VALUES ($1, $2, $3, 'expense', $4, $5, $6, $7, $8, $9, $10, 'manual', $11, $12)`,
      [
        txId,
        householdId,
        userId,
        payload.categoryGroup,
        payload.subCategory,
        title,
        plannerRow.name,
        amount,
        account.id,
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
        merchant: plannerRow.name,
        amount,
        type: "expense",
        categoryGroup: payload.categoryGroup,
        subCategory: payload.subCategory,
        accountId: account.id,
        accountName: account.name,
        source: "manual",
        occurredAt: occurredIso,
        note,
        plannerId,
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
