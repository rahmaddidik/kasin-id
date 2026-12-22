import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  AccountFormData,
  TransferAssetFormData,
} from "@/schemas/asset.schema";
import type {
  Account,
  AccountBadgeColor,
  AssetKind,
  AssetOverviewResponse,
  Transaction,
} from "@/types/domain";
import { resolveTransactionDateLabels } from "@/utils/dateFormat";

interface AccountRow {
  id: string;
  name: string;
  short_code: string;
  badge_color: AccountBadgeColor | null;
  subtitle: string | null;
  kind: AssetKind;
  balance: string;
  opening_balance: string;
  include_in_net_worth: boolean;
  is_saving_destination: boolean;
}

const mapAccountRow = (row: AccountRow): Account => ({
  id: row.id,
  name: row.name,
  shortCode: row.short_code,
  subtitle: row.subtitle ?? "",
  kind: row.kind,
  badgeColor: row.badge_color ?? undefined,
  balance: Number(row.balance),
  includeInNetWorth: row.include_in_net_worth,
});

const sumByKind = (accounts: readonly Account[], kind: AssetKind): number =>
  accounts
    .filter((acc) => acc.includeInNetWorth && acc.kind === kind)
    .reduce((sum, acc) => sum + acc.balance, 0);

export async function listHouseholdAccounts(
  pool: Pool,
  householdId: string,
): Promise<Account[]> {
  const { rows } = await pool.query<AccountRow>(
    `SELECT id, name, short_code, badge_color, subtitle, kind, balance::text,
            opening_balance::text, include_in_net_worth, is_saving_destination
     FROM accounts
     WHERE household_id = $1 AND archived_at IS NULL
     ORDER BY created_at ASC, id ASC`,
    [householdId],
  );
  return rows.map(mapAccountRow);
}

export async function readAssetOverview(
  pool: Pool,
  householdId: string,
): Promise<AssetOverviewResponse> {
  const accounts = await listHouseholdAccounts(pool, householdId);
  const included = accounts.filter((acc) => acc.includeInNetWorth);
  return {
    totalNetWorth: included.reduce((sum, acc) => sum + acc.balance, 0),
    includedCount: included.length,
    bankTotal: sumByKind(accounts, "bank"),
    investmentTotal: sumByKind(accounts, "investment"),
    ewalletTotal: sumByKind(accounts, "ewallet"),
    cashTotal: sumByKind(accounts, "cash"),
    otherTotal: sumByKind(accounts, "other"),
    accounts,
  };
}

export async function createHouseholdAccount(
  pool: Pool,
  householdId: string,
  payload: AccountFormData,
  now = new Date(),
  userId: string | null = null,
): Promise<Account> {
  const accountId = randomUUID();
  const amount = Math.round(payload.balance);
  const name = payload.name.trim();
  const shortCode = payload.shortCode.trim().toUpperCase();
  const subtitle = payload.subtitle.trim() || null;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [row],
    } = await client.query<AccountRow>(
      `INSERT INTO accounts (
         id, household_id, kind, name, short_code, badge_color, subtitle,
         reported_opening_balance, reported_opening_at, opening_balance,
         balance, include_in_net_worth, is_saving_destination
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, $8, $10, $11)
       RETURNING id, name, short_code, badge_color, subtitle, kind, balance::text,
                 opening_balance::text, include_in_net_worth, is_saving_destination`,
      [
        accountId,
        householdId,
        payload.kind,
        name,
        shortCode,
        payload.badgeColor ?? null,
        subtitle,
        amount,
        now,
        payload.includeInNetWorth,
        payload.kind === "investment",
      ],
    );

    if (amount > 0) {
      await client.query(
        `INSERT INTO transactions (
           id, household_id, created_by_user_id, type, category_group, sub_category,
           title, merchant, amount, account_id, source, occurred_at, note
         )
         VALUES ($1, $2, $3, 'income', 'saving', 'Saldo Awal', $4, $5, $6, $7, 'manual', $8, 'Registrasi akun & saldo awal')`,
        [
          randomUUID(),
          householdId,
          userId,
          `Saldo Awal · ${name}`,
          name,
          amount,
          accountId,
          now,
        ],
      );
    }

    await client.query("COMMIT");
    return mapAccountRow(row);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function updateHouseholdAccount(
  pool: Pool,
  householdId: string,
  accountId: string,
  payload: AccountFormData,
): Promise<Account> {
  if (!isValidUuid(accountId)) {
    throw new LedgerError(404, "Akun tidak ditemukan.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [existing],
    } = await client.query<AccountRow>(
      `SELECT id, name, short_code, badge_color, subtitle, kind, balance::text,
              opening_balance::text, include_in_net_worth, is_saving_destination
       FROM accounts
       WHERE household_id = $1 AND id = $2 AND archived_at IS NULL
       FOR UPDATE`,
      [householdId, accountId],
    );

    if (!existing) {
      throw new LedgerError(404, "Akun tidak ditemukan.");
    }

    const nextBalance = Math.round(payload.balance);
    const delta = nextBalance - Number(existing.balance);
    const nextOpening = Math.max(0, Number(existing.opening_balance) + delta);
    const subtitle = payload.subtitle.trim() || null;

    const {
      rows: [updated],
    } = await client.query<AccountRow>(
      `UPDATE accounts
       SET kind = $3,
           name = $4,
           short_code = $5,
           subtitle = $6,
           balance = $7,
           opening_balance = $8,
           include_in_net_worth = $9,
           is_saving_destination = $10,
           badge_color = $11,
           updated_at = now()
       WHERE household_id = $1 AND id = $2
       RETURNING id, name, short_code, badge_color, subtitle, kind, balance::text,
                 opening_balance::text, include_in_net_worth, is_saving_destination`,
      [
        householdId,
        accountId,
        payload.kind,
        payload.name.trim(),
        payload.shortCode.trim().toUpperCase(),
        subtitle,
        nextBalance,
        nextOpening,
        payload.includeInNetWorth,
        payload.kind === "investment",
        payload.badgeColor ?? null,
      ],
    );

    await client.query("COMMIT");
    return mapAccountRow(updated);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function archiveHouseholdAccount(
  pool: Pool,
  householdId: string,
  accountId: string,
  now = new Date(),
): Promise<{ id: string }> {
  if (!isValidUuid(accountId)) {
    throw new LedgerError(404, "Akun tidak ditemukan.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{ id: string }>(
      `SELECT id FROM accounts
       WHERE household_id = $1 AND archived_at IS NULL
       ORDER BY id ASC
       FOR UPDATE`,
      [householdId],
    );

    if (!rows.some((row) => row.id === accountId)) {
      throw new LedgerError(404, "Akun tidak ditemukan.");
    }
    if (rows.length < 2) {
      throw new LedgerError(400, "Minimal harus ada satu akun aset aktif.");
    }

    await client.query(
      `UPDATE accounts
       SET archived_at = $3, updated_at = $3
       WHERE household_id = $1 AND id = $2`,
      [householdId, accountId, now],
    );
    await client.query("COMMIT");
    return { id: accountId };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function transferHouseholdAssets(
  pool: Pool,
  householdId: string,
  userId: string,
  payload: TransferAssetFormData,
  now = new Date(),
): Promise<Transaction> {
  if (
    !isValidUuid(payload.fromAccountId) ||
    !isValidUuid(payload.toAccountId)
  ) {
    throw new LedgerError(404, "Rekening sumber atau tujuan tidak ditemukan.");
  }
  if (payload.fromAccountId === payload.toAccountId) {
    throw new LedgerError(400, "Rekening sumber dan tujuan tidak boleh sama.");
  }

  const amount = Math.round(payload.amount);
  const occurredDate = payload.occurredAt ? new Date(payload.occurredAt) : now;
  if (Number.isNaN(occurredDate.getTime())) {
    throw new LedgerError(400, "Tanggal transfer tidak valid.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<AccountRow>(
      `SELECT id, name, short_code, badge_color, subtitle, kind, balance::text,
              opening_balance::text, include_in_net_worth, is_saving_destination
       FROM accounts
       WHERE household_id = $1
         AND id = ANY($2::uuid[])
         AND archived_at IS NULL
       ORDER BY id ASC
       FOR UPDATE`,
      [householdId, [payload.fromAccountId, payload.toAccountId]],
    );

    const from = rows.find((row) => row.id === payload.fromAccountId);
    const to = rows.find((row) => row.id === payload.toAccountId);
    if (!from || !to) {
      throw new LedgerError(
        404,
        "Rekening sumber atau tujuan tidak ditemukan.",
      );
    }

    const fromBalance = Number(from.balance);
    if (fromBalance < amount) {
      throw new LedgerError(400, `Saldo ${from.name} tidak mencukupi.`);
    }

    await client.query(
      `UPDATE accounts SET balance = balance - $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, from.id, amount],
    );
    await client.query(
      `UPDATE accounts SET balance = balance + $3, updated_at = now()
       WHERE household_id = $1 AND id = $2`,
      [householdId, to.id, amount],
    );

    const isSavingTarget = to.kind === "investment" || to.is_saving_destination;
    const categoryGroup = isSavingTarget ? "saving" : "operasional";
    const subCategory = isSavingTarget ? "Investasi" : "Transfer Aset";
    const title = `Transfer · ${from.name} → ${to.name}`;
    const note = payload.note?.trim() || "Mutasi internal antar aset";
    const txId = randomUUID();
    const occurredIso = occurredDate.toISOString();

    await client.query(
      `INSERT INTO transactions (
         id, household_id, created_by_user_id, type, category_group,
         sub_category, title, merchant, amount, account_id,
         target_account_id, source, occurred_at, note
       )
       VALUES ($1, $2, $3, 'transfer', $4, $5, $6, $7, $8, $9, $10, 'manual', $11, $12)`,
      [
        txId,
        householdId,
        userId,
        categoryGroup,
        subCategory,
        title,
        to.name,
        amount,
        from.id,
        to.id,
        occurredIso,
        note,
      ],
    );

    await client.query("COMMIT");
    return {
      id: txId,
      title,
      merchant: to.name,
      amount,
      type: "transfer",
      categoryGroup,
      subCategory,
      accountId: from.id,
      accountName: from.name,
      targetAccountId: to.id,
      targetAccountName: to.name,
      source: "manual",
      occurredAt: occurredIso,
      note,
      ...resolveTransactionDateLabels(occurredIso, now),
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
