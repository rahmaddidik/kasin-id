import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import {
  type AccountLockRow,
  applyBalanceDelta,
  deleteHouseholdTransaction,
  deleteHouseholdTransactionTx,
  syncAccountBalances,
  type TransactionLockRow,
} from "@/lib/transactionsDelete";
import {
  listHouseholdTransactions,
  queryHouseholdTransaction,
  readHouseholdTransaction,
} from "@/lib/transactionsQuery";
import type { TransactionEditFormData } from "@/schemas/transaction.schema";
import type { ManualTransactionPayload } from "@/services/transaction.service";
import type { Transaction } from "@/types/domain";
import { onboardingDate } from "@/utils/onboarding";

export {
  deleteHouseholdTransaction,
  deleteHouseholdTransactionTx,
  listHouseholdTransactions,
  readHouseholdTransaction,
};

export async function createHouseholdManualTransactionTx(
  client: PoolClient,
  householdId: string,
  userId: string,
  payload: ManualTransactionPayload,
  now = new Date(),
): Promise<Transaction> {
  if (!isValidUuid(payload.accountId)) {
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  }
  const occurredDate = new Date(payload.occurredAt);
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal transaksi tidak valid.");
  }
  const amount = Math.round(payload.amount);

  const {
    rows: [account],
  } = await client.query<AccountLockRow>(
    `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
     FROM accounts
     WHERE household_id = $1 AND id = $2 AND archived_at IS NULL
     FOR UPDATE`,
    [householdId, payload.accountId],
  );
  if (!account) {
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  }

  const currentBalance = Number(account.balance);
  if (payload.type === "expense" && currentBalance < amount) {
    throw new LedgerError(400, `Saldo ${account.name} tidak mencukupi.`);
  }

  const nextBalance =
    payload.type === "income"
      ? currentBalance + amount
      : currentBalance - amount;

  await client.query(
    `UPDATE accounts SET balance = $3, updated_at = now()
     WHERE household_id = $1 AND id = $2`,
    [householdId, account.id, nextBalance],
  );

  const txId = randomUUID();
  const label = payload.note?.trim() || payload.subCategory;
  const note = payload.note?.trim() || null;

  await client.query(
    `INSERT INTO transactions (
       id, household_id, created_by_user_id, type, category_group,
       sub_category, title, merchant, amount, account_id,
       source, occurred_at, note
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'manual', $11, $12)`,
    [
      txId,
      householdId,
      userId,
      payload.type,
      payload.categoryGroup,
      payload.subCategory,
      label,
      label,
      amount,
      account.id,
      occurredDate.toISOString(),
      note,
    ],
  );

  return queryHouseholdTransaction(client, householdId, txId, now);
}

export async function createHouseholdManualTransaction(
  pool: Pool,
  householdId: string,
  userId: string,
  payload: ManualTransactionPayload,
  now = new Date(),
): Promise<Transaction> {
  if (!isValidUuid(payload.accountId)) {
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  }
  const occurredDate = new Date(payload.occurredAt);
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal transaksi tidak valid.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const created = await createHouseholdManualTransactionTx(
      client,
      householdId,
      userId,
      payload,
      now,
    );
    await client.query("COMMIT");
    return created;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function updateHouseholdTransactionTx(
  client: PoolClient,
  householdId: string,
  transactionId: string,
  payload: TransactionEditFormData,
  now = new Date(),
): Promise<Transaction> {
  if (!isValidUuid(transactionId) || !isValidUuid(payload.accountId)) {
    throw new LedgerError(404, "Transaksi atau rekening tidak ditemukan.");
  }
  const occurredDate = new Date(payload.occurredAt);
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal transaksi tidak valid.");
  }
  const nextAmount = Math.round(payload.amount);

  const {
    rows: [householdRow],
  } = await client.query<{ timezone: string }>(
    `SELECT timezone FROM households WHERE id = $1`,
    [householdId],
  );

  const {
    rows: [onboardingRow],
  } = await client.query<{ included_opening_expense_id: string | null }>(
    `SELECT included_opening_expense_id
     FROM household_onboarding
     WHERE household_id = $1
     FOR UPDATE`,
    [householdId],
  );

  const {
    rows: [existing],
  } = await client.query<TransactionLockRow>(
    `SELECT id, type, amount::text, account_id, target_account_id, debt_id, planner_id
     FROM transactions
     WHERE household_id = $1 AND id = $2
     FOR UPDATE`,
    [householdId, transactionId],
  );
  if (!existing) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  if (existing.debt_id) {
    throw new LedgerError(
      400,
      "Pembayaran cicilan tidak dapat diubah dari riwayat transaksi.",
    );
  }
  if (existing.planner_id) {
    throw new LedgerError(
      400,
      "Transaksi planner tidak dapat diubah dari riwayat transaksi.",
    );
  }

  const isIncludedOpening =
    onboardingRow?.included_opening_expense_id === transactionId;

  if (isIncludedOpening) {
    if (payload.type !== "expense") {
      throw new LedgerError(
        400,
        "Jenis pengeluaran awal yang sudah termasuk saldo tidak dapat diubah.",
      );
    }
    if (payload.accountId !== existing.account_id) {
      throw new LedgerError(
        400,
        "Rekening pengeluaran awal yang sudah termasuk saldo tidak dapat diubah.",
      );
    }

    const {
      rows: [primaryAccount],
    } = await client.query<AccountLockRow>(
      `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
       FROM accounts
       WHERE household_id = $1 AND id = $2
       FOR UPDATE`,
      [householdId, existing.account_id],
    );
    if (!primaryAccount) {
      throw new LedgerError(404, "Rekening tidak ditemukan.");
    }

    const timezone = householdRow?.timezone ?? "Asia/Jakarta";
    if (
      onboardingDate(occurredDate, timezone) >
      onboardingDate(primaryAccount.reported_opening_at, timezone)
    ) {
      throw new LedgerError(
        400,
        "Tanggal pengeluaran awal tidak boleh melewati tanggal saldo awal.",
      );
    }

    const delta = nextAmount - Number(existing.amount);
    if (Number(primaryAccount.opening_balance) + delta < 0) {
      throw new LedgerError(400, "Nominal pengeluaran tidak valid.");
    }

    await client.query(
      `UPDATE accounts
       SET opening_balance = opening_balance + $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, primaryAccount.id, delta],
    );

    await client.query(
      `UPDATE transactions
       SET title = $3, merchant = $3, amount = $4, category_group = $5,
           sub_category = $6, occurred_at = $7, note = $8, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [
        householdId,
        transactionId,
        payload.title.trim(),
        nextAmount,
        payload.categoryGroup,
        payload.subCategory,
        occurredDate.toISOString(),
        payload.note?.trim() || null,
      ],
    );

    return queryHouseholdTransaction(client, householdId, transactionId, now);
  }

  if (existing.type !== "transfer" && payload.type === "transfer") {
    throw new LedgerError(
      400,
      "Ubah jenis ke transfer tidak didukung. Buat transfer baru.",
    );
  }

  const nextTargetAccountId =
    payload.type === "transfer" ? existing.target_account_id : null;
  if (
    payload.type === "transfer" &&
    (!nextTargetAccountId || nextTargetAccountId === payload.accountId)
  ) {
    throw new LedgerError(400, "Rekening sumber dan tujuan tidak boleh sama.");
  }

  const accountIds = Array.from(
    new Set(
      [
        existing.account_id,
        existing.target_account_id,
        payload.accountId,
        nextTargetAccountId,
      ].filter((id): id is string => Boolean(id)),
    ),
  );

  const { rows: accountRows } = await client.query<AccountLockRow>(
    `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
     FROM accounts
     WHERE household_id = $1 AND id = ANY($2::uuid[])
     ORDER BY id ASC
     FOR UPDATE`,
    [householdId, accountIds],
  );

  const targetAccount = accountRows.find((row) => row.id === payload.accountId);
  if (
    !targetAccount ||
    (payload.accountId !== existing.account_id &&
      targetAccount.archived_at !== null)
  ) {
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  }

  const balances = new Map(
    accountRows.map((row) => [row.id, Number(row.balance)]),
  );

  applyBalanceDelta(
    balances,
    {
      accountId: existing.account_id,
      targetAccountId: existing.target_account_id,
      type: existing.type,
      amount: Number(existing.amount),
    },
    -1,
  );
  applyBalanceDelta(
    balances,
    {
      accountId: payload.accountId,
      targetAccountId: nextTargetAccountId,
      type: payload.type,
      amount: nextAmount,
    },
    1,
  );

  for (const balance of balances.values()) {
    if (balance < 0) {
      throw new LedgerError(
        400,
        "Saldo rekening tidak mencukupi untuk perubahan ini.",
      );
    }
  }

  await syncAccountBalances(client, householdId, accountRows, balances);

  await client.query(
    `UPDATE transactions
     SET title = $3, merchant = $3, amount = $4, type = $5,
         category_group = $6, sub_category = $7, account_id = $8,
         target_account_id = $9, occurred_at = $10, note = $11, updated_at = now()
     WHERE household_id = $1 AND id = $2`,
    [
      householdId,
      transactionId,
      payload.title.trim(),
      nextAmount,
      payload.type,
      payload.categoryGroup,
      payload.subCategory,
      payload.accountId,
      nextTargetAccountId,
      occurredDate.toISOString(),
      payload.note?.trim() || null,
    ],
  );

  return queryHouseholdTransaction(client, householdId, transactionId, now);
}

export async function updateHouseholdTransaction(
  pool: Pool,
  householdId: string,
  transactionId: string,
  payload: TransactionEditFormData,
  now = new Date(),
): Promise<Transaction> {
  if (!isValidUuid(transactionId) || !isValidUuid(payload.accountId)) {
    throw new LedgerError(404, "Transaksi atau rekening tidak ditemukan.");
  }
  const occurredDate = new Date(payload.occurredAt);
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal transaksi tidak valid.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updated = await updateHouseholdTransactionTx(
      client,
      householdId,
      transactionId,
      payload,
      now,
    );
    await client.query("COMMIT");
    return updated;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
