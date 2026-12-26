import type { PoolClient } from "pg";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { INCOME_SOURCE_OPTIONS } from "@/constants/transactions";
import {
  type ActiveAccountRow,
  type ChatDraftProposal,
  type ChatProposalResult,
  formatAmountCompactId,
  resolveAccountForDraft,
  resolveOccurredAtInTimezone,
} from "@/lib/chatActionHelpers";
import {
  buildUpdateTransactionDraftProposal,
  type UpdateDraftRawInput,
} from "@/lib/chatActionUpdatePreview";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import { applyBalanceDelta } from "@/lib/transactionsDelete";
import type {
  ChatActionCreatePayload,
  ChatActionPreview,
} from "@/schemas/chat.schema";
import { manualTransactionCreateSchema } from "@/schemas/transaction.schema";
import type { CategoryGroupKey, TransactionType } from "@/types/domain";
import { formatDisplayDate } from "@/utils/dateFormat";

export { buildUpdateTransactionDraftProposal, type UpdateDraftRawInput };

export interface CreateDraftRawInput {
  type: "expense" | "income";
  amount: number;
  categoryGroup?: CategoryGroupKey;
  subCategory?: string;
  accountId?: string;
  accountName?: string;
  occurredAt?: string;
  occurredDate?: string;
  occurredTime?: string;
  note?: string;
}

function normalizeCreateCategory(
  type: "expense" | "income",
  categoryGroup?: CategoryGroupKey,
  subCategory?: string,
): { categoryGroup: CategoryGroupKey; subCategory: string } {
  const group: CategoryGroupKey = categoryGroup ?? "operasional";
  const allowed =
    type === "income"
      ? INCOME_SOURCE_OPTIONS
      : CATEGORY_GROUPS[group].subCategories;
  const trimmed = subCategory?.trim();
  if (trimmed) {
    const exact = allowed.find(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exact) return { categoryGroup: group, subCategory: exact };
    const partial = allowed.find((item) =>
      item.toLowerCase().includes(trimmed.toLowerCase()),
    );
    if (partial) return { categoryGroup: group, subCategory: partial };
  }
  return {
    categoryGroup: group,
    subCategory:
      type === "income"
        ? "Lainnya"
        : (allowed[allowed.length - 1] ?? "Lainnya"),
  };
}

export async function buildCreateTransactionDraftProposal(
  client: PoolClient,
  householdId: string,
  rawInput: CreateDraftRawInput,
  now = new Date(),
): Promise<ChatProposalResult> {
  const {
    rows: [household],
  } = await client.query<{ timezone: string }>(
    "SELECT timezone FROM households WHERE id = $1",
    [householdId],
  );
  if (!household) {
    throw new LedgerError(404, "Buku kas tidak ditemukan.");
  }

  const accountResult = await resolveAccountForDraft(client, householdId, {
    accountId: rawInput.accountId,
    accountName: rawInput.accountName,
  });
  if (!accountResult.ok) {
    return accountResult.clarification;
  }
  const account = accountResult.account;

  const occurredDate = await resolveOccurredAtInTimezone(
    client,
    household.timezone,
    rawInput,
    now,
  );
  const { categoryGroup, subCategory } = normalizeCreateCategory(
    rawInput.type,
    rawInput.categoryGroup,
    rawInput.subCategory,
  );

  const parsed = manualTransactionCreateSchema.safeParse({
    type: rawInput.type,
    amount: Math.round(rawInput.amount),
    categoryGroup,
    subCategory,
    accountId: account.id,
    occurredAt: occurredDate.toISOString(),
    note: rawInput.note?.trim() || undefined,
  });
  if (!parsed.success) {
    throw new LedgerError(
      400,
      parsed.error.issues[0]?.message ?? "Format transaksi tidak valid.",
    );
  }

  const payload: ChatActionCreatePayload = parsed.data;
  const currentBalance = Number(account.balance);
  if (payload.type === "expense" && currentBalance < payload.amount) {
    throw new LedgerError(400, `Saldo ${account.name} tidak mencukupi.`);
  }

  const nextBalance =
    payload.type === "income"
      ? currentBalance + payload.amount
      : currentBalance - payload.amount;

  const { rows: duplicates } = await client.query<{
    id: string;
    title: string;
    amount: string;
    account_name: string;
    occurred_at: Date;
  }>(
    `SELECT t.id, t.title, t.amount::text, a.name AS account_name, t.occurred_at
     FROM transactions t
     JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
     WHERE t.household_id = $1
       AND t.type = $2
       AND t.amount = $3
       AND t.account_id = $4
       AND ABS(EXTRACT(EPOCH FROM t.occurred_at - $5::timestamptz)) <= 86400
     ORDER BY t.occurred_at DESC
     LIMIT 3`,
    [householdId, payload.type, payload.amount, account.id, payload.occurredAt],
  );

  const title = payload.note?.trim() || payload.subCategory;
  const categoryLabel =
    payload.type === "income"
      ? `Pemasukan · ${payload.subCategory}`
      : `${CATEGORY_GROUPS[payload.categoryGroup].label} · ${payload.subCategory}`;
  const impactSummary =
    payload.type === "income"
      ? `Saldo ${account.name} bertambah ${formatAmountCompactId(payload.amount)}.`
      : `Saldo ${account.name} berkurang ${formatAmountCompactId(payload.amount)}.`;

  return {
    actionType: "transaction.create",
    payload,
    preview: {
      heading:
        payload.type === "income" ? "Tinjau pemasukan" : "Tinjau pengeluaran",
      amount: payload.amount,
      transactionType: payload.type,
      title,
      note: payload.note,
      accountId: account.id,
      accountName: account.name,
      categoryGroup: payload.categoryGroup,
      subCategory: payload.subCategory,
      categoryLabel,
      occurredAt: payload.occurredAt,
      displayDate: formatDisplayDate(occurredDate),
      impactSummary,
      balanceImpacts: [
        {
          accountId: account.id,
          accountName: account.name,
          before: currentBalance,
          after: nextBalance,
          delta: nextBalance - currentBalance,
        },
      ],
      duplicateCandidates: duplicates.map((dup) => ({
        id: dup.id,
        title: dup.title,
        amount: Number(dup.amount),
        accountName: dup.account_name,
        displayDate: formatDisplayDate(dup.occurred_at),
      })),
      destructive: false,
      confirmLabel: "Simpan transaksi",
    },
    snapshot: {
      accounts: [{ id: account.id, balance: currentBalance }],
    },
  };
}

export async function buildDeleteTransactionDraftProposal(
  client: PoolClient,
  householdId: string,
  transactionId: string,
): Promise<ChatDraftProposal> {
  if (!isValidUuid(transactionId)) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const {
    rows: [onboarding],
  } = await client.query<{ included_opening_expense_id: string | null }>(
    `SELECT included_opening_expense_id
     FROM household_onboarding
     WHERE household_id = $1`,
    [householdId],
  );

  const {
    rows: [existing],
  } = await client.query<{
    id: string;
    title: string;
    amount: string;
    type: TransactionType;
    category_group: CategoryGroupKey;
    sub_category: string;
    account_id: string;
    account_name: string;
    target_account_id: string | null;
    occurred_at: Date;
    note: string | null;
    debt_id: string | null;
    planner_id: string | null;
    updated_at: Date;
  }>(
    `SELECT t.id, t.title, t.amount::text, t.type, t.category_group, t.sub_category,
            t.account_id, a.name AS account_name, t.target_account_id, t.occurred_at,
            t.note, t.debt_id, t.planner_id, t.updated_at
     FROM transactions t
     JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
     WHERE t.household_id = $1 AND t.id = $2`,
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
    onboarding?.included_opening_expense_id === existing.id;

  const accountIds = Array.from(
    new Set(
      [existing.account_id, existing.target_account_id].filter(
        (id): id is string => Boolean(id),
      ),
    ),
  );
  const { rows: accountRows } = await client.query<ActiveAccountRow>(
    `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
     FROM accounts
     WHERE household_id = $1 AND id = ANY($2::uuid[])
     ORDER BY id ASC`,
    [householdId, accountIds],
  );

  const balanceImpacts: ChatActionPreview["balanceImpacts"] = [];
  let impactSummary = "";

  if (isIncludedOpening) {
    const primary = accountRows[0];
    const currentOpening = primary ? Number(primary.opening_balance) : 0;
    const nextOpening = Math.max(0, currentOpening - amount);
    if (primary) {
      balanceImpacts.push({
        accountId: primary.id,
        accountName: primary.name,
        before: currentOpening,
        after: nextOpening,
        delta: nextOpening - currentOpening,
        isOpeningAdjustment: true,
      });
    }
    impactSummary = `Pengeluaran awal dihapus dari catatan; saldo ${existing.account_name} tetap.`;
  } else {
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
    for (const row of accountRows) {
      const before = Number(row.balance);
      const after = balances.get(row.id) ?? before;
      if (before !== after) {
        balanceImpacts.push({
          accountId: row.id,
          accountName: row.name,
          before,
          after,
          delta: after - before,
        });
      }
    }
    impactSummary = balanceImpacts
      .map((item) =>
        item.delta > 0
          ? `Saldo ${item.accountName} kembali bertambah ${formatAmountCompactId(item.delta)}.`
          : `Saldo ${item.accountName} berkurang ${formatAmountCompactId(Math.abs(item.delta))}.`,
      )
      .join(" ");
  }

  return {
    actionType: "transaction.delete",
    payload: { transactionId: existing.id },
    preview: {
      heading: "Tinjau hapus transaksi",
      amount,
      transactionType: existing.type,
      title: existing.title,
      note: existing.note ?? undefined,
      accountId: existing.account_id,
      accountName: existing.account_name,
      categoryGroup: existing.category_group,
      subCategory: existing.sub_category,
      categoryLabel: `${CATEGORY_GROUPS[existing.category_group].label} · ${existing.sub_category}`,
      occurredAt: existing.occurred_at.toISOString(),
      displayDate: formatDisplayDate(existing.occurred_at),
      impactSummary,
      balanceImpacts,
      isIncludedOpeningExpense: isIncludedOpening,
      destructive: true,
      confirmLabel: "Hapus transaksi",
    },
    snapshot: {
      transactionId: existing.id,
      transactionUpdatedAt: existing.updated_at.toISOString(),
      isIncludedOpeningExpense: isIncludedOpening,
      accounts: accountRows.map((row) => ({
        id: row.id,
        balance: Number(row.balance),
        openingBalance: Number(row.opening_balance),
      })),
    },
  };
}
