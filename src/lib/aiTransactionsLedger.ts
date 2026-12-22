import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { INCOME_SOURCE_OPTIONS } from "@/constants/transactions";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import {
  type AccountLockRow,
  applyBalanceDelta,
  syncAccountBalances,
} from "@/lib/transactionsDelete";
import { queryHouseholdTransaction } from "@/lib/transactionsQuery";
import { aiBatchCreateSchema } from "@/schemas/ai.schema";
import type { AiDraftTransaction, Transaction } from "@/types/domain";

function validateCategory(draft: AiDraftTransaction): boolean {
  if (draft.type === "income")
    return (
      draft.categoryGroup === "saving" &&
      INCOME_SOURCE_OPTIONS.includes(draft.subCategory)
    );
  if (draft.type === "transfer") {
    return (
      (draft.categoryGroup === "operasional" &&
        draft.subCategory === "Transfer Aset") ||
      (draft.categoryGroup === "saving" &&
        CATEGORY_GROUPS.saving.subCategories.includes(draft.subCategory))
    );
  }
  return CATEGORY_GROUPS[draft.categoryGroup].subCategories.includes(
    draft.subCategory,
  );
}

function matchesSavedDraft(
  transaction: Transaction,
  draft: AiDraftTransaction,
): boolean {
  return (
    transaction.id === draft.id &&
    transaction.title === draft.title &&
    transaction.merchant === draft.merchant &&
    transaction.amount === draft.amount &&
    transaction.type === draft.type &&
    transaction.categoryGroup === draft.categoryGroup &&
    transaction.subCategory === draft.subCategory &&
    transaction.accountId === draft.accountId &&
    transaction.targetAccountId ===
      (draft.type === "transfer" ? draft.targetAccountId : undefined) &&
    transaction.source === draft.source &&
    new Date(transaction.occurredAt).getTime() ===
      new Date(draft.occurredAt).getTime() &&
    (transaction.note ?? "") === (draft.note ?? "") &&
    (transaction.receiptFilename ?? "") === (draft.receiptFilename ?? "") &&
    transaction.ocrConfidence === draft.confidence &&
    JSON.stringify(transaction.items ?? []) ===
      JSON.stringify(draft.items ?? [])
  );
}

export async function createHouseholdAiTransactions(
  pool: Pool,
  householdId: string,
  userId: string,
  input: readonly AiDraftTransaction[],
  now = new Date(),
): Promise<Transaction[]> {
  const parsed = aiBatchCreateSchema.safeParse({ drafts: input });
  if (!parsed.success)
    throw new LedgerError(
      400,
      parsed.error.issues[0]?.message ?? "Draft transaksi tidak valid.",
    );
  const { drafts } = parsed.data;
  const accountIds = new Set<string>();
  for (const draft of drafts) {
    if (!validateCategory(draft))
      throw new LedgerError(400, `Kategori "${draft.title}" tidak valid.`);
    if (
      !isValidUuid(draft.accountId) ||
      (draft.type === "transfer" && !isValidUuid(draft.targetAccountId ?? ""))
    ) {
      throw new LedgerError(
        400,
        `Pilih rekening yang valid untuk "${draft.title}".`,
      );
    }
    accountIds.add(draft.accountId);
    if (draft.type === "transfer" && draft.targetAccountId)
      accountIds.add(draft.targetAccountId);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT id FROM households WHERE id = $1 FOR UPDATE", [
      householdId,
    ]);
    const existing = await client.query<{
      id: string;
      created_by_user_id: string | null;
    }>(
      "SELECT id, created_by_user_id FROM transactions WHERE household_id = $1 AND id = ANY($2::uuid[]) ORDER BY id FOR UPDATE",
      [householdId, drafts.map((draft) => draft.id)],
    );

    if (existing.rows.length) {
      if (
        existing.rows.length !== drafts.length ||
        existing.rows.some((row) => row.created_by_user_id !== userId)
      ) {
        throw new LedgerError(
          409,
          "Sebagian draft sudah pernah disimpan. Muat ulang riwayat transaksi.",
        );
      }
      const saved: Transaction[] = [];
      for (const draft of drafts) {
        const transaction = await queryHouseholdTransaction(
          client,
          householdId,
          draft.id,
          now,
        );
        if (!matchesSavedDraft(transaction, draft))
          throw new LedgerError(
            409,
            "Draft ini sudah disimpan dengan detail berbeda. Periksa riwayat transaksi.",
          );
        saved.push(transaction);
      }
      await client.query("COMMIT");
      return saved;
    }

    const { rows: accounts } = await client.query<AccountLockRow>(
      `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
       FROM accounts WHERE household_id = $1 AND id = ANY($2::uuid[]) AND archived_at IS NULL
       ORDER BY id FOR UPDATE`,
      [householdId, [...accountIds]],
    );
    if (accounts.length !== accountIds.size)
      throw new LedgerError(
        404,
        "Salah satu rekening tidak tersedia dalam buku kas ini.",
      );
    const balances = new Map(
      accounts.map((account) => [account.id, Number(account.balance)]),
    );
    const chronological = [...drafts].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );
    for (const draft of chronological) {
      if (
        draft.type !== "income" &&
        (balances.get(draft.accountId) ?? 0) < draft.amount
      ) {
        const account = accounts.find((item) => item.id === draft.accountId);
        throw new LedgerError(
          400,
          `Saldo ${account?.name} tidak mencukupi untuk "${draft.title}".`,
        );
      }
      applyBalanceDelta(
        balances,
        {
          accountId: draft.accountId,
          targetAccountId:
            draft.type === "transfer" ? (draft.targetAccountId ?? null) : null,
          type: draft.type,
          amount: draft.amount,
        },
        1,
      );
    }
    if (
      [...balances.values()].some(
        (balance) => !Number.isSafeInteger(balance) || balance < 0,
      )
    ) {
      throw new LedgerError(400, "Saldo setelah transaksi tidak valid.");
    }

    await syncAccountBalances(client, householdId, accounts, balances);
    const created: Transaction[] = [];
    for (const draft of drafts) {
      await client.query(
        `INSERT INTO transactions (id, household_id, created_by_user_id, type, category_group, sub_category,
          title, merchant, amount, account_id, target_account_id, source, occurred_at, note, receipt_filename, ocr_confidence)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          draft.id,
          householdId,
          userId,
          draft.type,
          draft.categoryGroup,
          draft.subCategory,
          draft.title,
          draft.merchant || null,
          draft.amount,
          draft.accountId,
          draft.type === "transfer" ? draft.targetAccountId : null,
          draft.source,
          new Date(draft.occurredAt),
          draft.note || null,
          draft.receiptFilename || null,
          draft.confidence,
        ],
      );
      for (const [index, item] of (draft.items ?? []).entries()) {
        await client.query(
          "INSERT INTO transaction_items (id, transaction_id, name, qty_label, amount, sort_order) VALUES ($1,$2,$3,$4,$5,$6)",
          [
            randomUUID(),
            draft.id,
            item.name,
            item.qtyLabel,
            item.amount,
            index,
          ],
        );
      }
      created.push(
        await queryHouseholdTransaction(client, householdId, draft.id, now),
      );
    }
    await client.query("COMMIT");
    return created;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new LedgerError(
        409,
        "Identitas draft sudah digunakan. Periksa riwayat transaksi.",
      );
    }
    throw error;
  } finally {
    client.release();
  }
}
