import type { Pool, PoolClient } from "pg";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type { TransactionType } from "@/types/domain";

export interface TransactionLockRow {
  id: string;
  type: TransactionType;
  amount: string;
  account_id: string;
  target_account_id: string | null;
  debt_id: string | null;
  planner_id: string | null;
}

export interface AccountLockRow {
  id: string;
  name: string;
  balance: string;
  opening_balance: string;
  reported_opening_at: Date;
  archived_at: Date | null;
}

export const applyBalanceDelta = (
  balances: Map<string, number>,
  tx: {
    accountId: string;
    targetAccountId: string | null;
    type: TransactionType;
    amount: number;
  },
  direction: 1 | -1,
): void => {
  const sourceBalance = balances.get(tx.accountId);
  if (sourceBalance !== undefined) {
    const delta = tx.type === "income" ? tx.amount : -tx.amount;
    balances.set(tx.accountId, sourceBalance + delta * direction);
  }
  if (tx.type === "transfer" && tx.targetAccountId) {
    const targetBalance = balances.get(tx.targetAccountId);
    if (targetBalance !== undefined) {
      balances.set(tx.targetAccountId, targetBalance + tx.amount * direction);
    }
  }
};

export async function syncAccountBalances(
  client: PoolClient,
  householdId: string,
  accountRows: readonly AccountLockRow[],
  balances: ReadonlyMap<string, number>,
): Promise<void> {
  for (const row of accountRows) {
    const nextBalance = balances.get(row.id);
    if (nextBalance !== undefined && nextBalance !== Number(row.balance)) {
      await client.query(
        `UPDATE accounts SET balance = $3, updated_at = now()
         WHERE household_id = $1 AND id = $2`,
        [householdId, row.id, nextBalance],
      );
    }
  }
}

export async function deleteHouseholdTransactionTx(
  client: PoolClient,
  householdId: string,
  transactionId: string,
): Promise<{ id: string; deleted: boolean }> {
  if (!isValidUuid(transactionId)) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const {
    rows: [onboarding],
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
  if (existing.debt_id || existing.planner_id) {
    throw new LedgerError(
      400,
      "Transaksi cicilan atau planner belum dapat dihapus dari sini.",
    );
  }

  const amount = Number(existing.amount);
  const isIncludedOpening =
    onboarding?.included_opening_expense_id === transactionId;

  if (isIncludedOpening) {
    await client.query(
      `UPDATE household_onboarding
       SET included_opening_expense_id = NULL, updated_at = now()
       WHERE household_id = $1 AND included_opening_expense_id = $2`,
      [householdId, transactionId],
    );
    await client.query(
      `UPDATE accounts
       SET opening_balance = GREATEST(0, opening_balance - $3), updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, existing.account_id, amount],
    );
  } else {
    const accountIds = Array.from(
      new Set(
        [existing.account_id, existing.target_account_id].filter(
          (id): id is string => Boolean(id),
        ),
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

    const balances = new Map(
      accountRows.map((row) => [row.id, Number(row.balance)]),
    );

    applyBalanceDelta(
      balances,
      {
        accountId: existing.account_id,
        targetAccountId: existing.target_account_id,
        type: existing.type,
        amount,
      },
      -1,
    );

    for (const balance of balances.values()) {
      if (balance < 0) {
        throw new LedgerError(
          400,
          "Transaksi tidak dapat dihapus karena saldo rekening akan menjadi negatif.",
        );
      }
    }

    await syncAccountBalances(client, householdId, accountRows, balances);
  }

  await client.query(
    `DELETE FROM transaction_items WHERE transaction_id = $1`,
    [transactionId],
  );
  await client.query(
    `DELETE FROM transactions WHERE household_id = $1 AND id = $2`,
    [householdId, transactionId],
  );

  return { id: transactionId, deleted: true };
}

export async function deleteHouseholdTransaction(
  pool: Pool,
  householdId: string,
  transactionId: string,
): Promise<{ id: string; deleted: boolean }> {
  if (!isValidUuid(transactionId)) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await deleteHouseholdTransactionTx(
      client,
      householdId,
      transactionId,
    );
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
