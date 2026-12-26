import type { PoolClient } from "pg";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { TRANSACTION_TYPE_LABEL } from "@/constants/transactions";
import {
  type ActiveAccountRow,
  type ChatProposalResult,
  formatAmountCompactId,
  resolveAccountForDraft,
  resolveOccurredAtInTimezone,
} from "@/lib/chatActionHelpers";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import { applyBalanceDelta } from "@/lib/transactionsDelete";
import type { ChatActionPreview } from "@/schemas/chat.schema";
import { transactionEditSchema } from "@/schemas/transaction.schema";
import type { CategoryGroupKey, TransactionType } from "@/types/domain";
import { formatDisplayDate } from "@/utils/dateFormat";
import { onboardingDate } from "@/utils/onboarding";

export interface UpdateDraftRawInput {
  transactionId: string;
  title?: string;
  amount?: number;
  type?: TransactionType;
  categoryGroup?: CategoryGroupKey;
  subCategory?: string;
  accountId?: string;
  accountName?: string;
  occurredAt?: string;
  occurredDate?: string;
  occurredTime?: string;
  note?: string;
}

export async function buildUpdateTransactionDraftProposal(
  client: PoolClient,
  householdId: string,
  rawInput: UpdateDraftRawInput,
  now = new Date(),
): Promise<ChatProposalResult> {
  if (!isValidUuid(rawInput.transactionId)) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const {
    rows: [household],
  } = await client.query<{ timezone: string }>(
    "SELECT timezone FROM households WHERE id = $1",
    [householdId],
  );
  if (!household) {
    throw new LedgerError(404, "Buku kas tidak ditemukan.");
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
    [householdId, rawInput.transactionId],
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

  let nextAccountId = existing.account_id;
  if (rawInput.accountId || rawInput.accountName) {
    const accountResult = await resolveAccountForDraft(client, householdId, {
      accountId: rawInput.accountId,
      accountName: rawInput.accountName,
    });
    if (!accountResult.ok) {
      return accountResult.clarification;
    }
    nextAccountId = accountResult.account.id;
  }

  const nextOccurredDate =
    rawInput.occurredDate || rawInput.occurredAt
      ? await resolveOccurredAtInTimezone(
          client,
          household.timezone,
          rawInput,
          now,
        )
      : existing.occurred_at;

  const nextType = rawInput.type ?? existing.type;
  const nextCategoryGroup = rawInput.categoryGroup ?? existing.category_group;
  const nextSubCategory = rawInput.subCategory?.trim() || existing.sub_category;
  const nextTitle =
    rawInput.title?.trim() ||
    (rawInput.note?.trim() && rawInput.note.trim() !== existing.note
      ? rawInput.note.trim()
      : existing.title);

  const parsed = transactionEditSchema.safeParse({
    title: nextTitle,
    amount: Math.round(rawInput.amount ?? Number(existing.amount)),
    type: nextType,
    categoryGroup: nextCategoryGroup,
    subCategory: nextSubCategory,
    accountId: nextAccountId,
    occurredAt: nextOccurredDate.toISOString(),
    note: rawInput.note !== undefined ? rawInput.note : (existing.note ?? ""),
  });
  if (!parsed.success) {
    throw new LedgerError(
      400,
      parsed.error.issues[0]?.message ?? "Format transaksi tidak valid.",
    );
  }

  const editValues = parsed.data;
  const isIncludedOpening =
    onboarding?.included_opening_expense_id === existing.id;

  if (existing.type !== "transfer" && editValues.type === "transfer") {
    throw new LedgerError(
      400,
      "Ubah jenis ke transfer tidak didukung. Buat transfer baru.",
    );
  }

  const nextTargetAccountId =
    editValues.type === "transfer" ? existing.target_account_id : null;
  if (
    editValues.type === "transfer" &&
    (!nextTargetAccountId || nextTargetAccountId === editValues.accountId)
  ) {
    throw new LedgerError(400, "Rekening sumber dan tujuan tidak boleh sama.");
  }

  const accountIds = Array.from(
    new Set(
      [
        existing.account_id,
        existing.target_account_id,
        editValues.accountId,
        nextTargetAccountId,
      ].filter((id): id is string => Boolean(id)),
    ),
  );

  const { rows: accountRows } = await client.query<ActiveAccountRow>(
    `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
     FROM accounts
     WHERE household_id = $1 AND id = ANY($2::uuid[])
     ORDER BY id ASC`,
    [householdId, accountIds],
  );

  const targetAccount = accountRows.find(
    (row) => row.id === editValues.accountId,
  );
  if (
    !targetAccount ||
    (editValues.accountId !== existing.account_id &&
      targetAccount.archived_at !== null)
  ) {
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  }

  const balanceImpacts: ChatActionPreview["balanceImpacts"] = [];
  let impactSummary = "";

  if (isIncludedOpening) {
    if (editValues.type !== "expense") {
      throw new LedgerError(
        400,
        "Jenis pengeluaran awal yang sudah termasuk saldo tidak dapat diubah.",
      );
    }
    if (editValues.accountId !== existing.account_id) {
      throw new LedgerError(
        400,
        "Rekening pengeluaran awal yang sudah termasuk saldo tidak dapat diubah.",
      );
    }
    if (
      onboardingDate(nextOccurredDate, household.timezone) >
      onboardingDate(targetAccount.reported_opening_at, household.timezone)
    ) {
      throw new LedgerError(
        400,
        "Tanggal pengeluaran awal tidak boleh melewati tanggal saldo awal.",
      );
    }
    const delta = editValues.amount - Number(existing.amount);
    if (Number(targetAccount.opening_balance) + delta < 0) {
      throw new LedgerError(400, "Nominal pengeluaran tidak valid.");
    }
    const currentOpening = Number(targetAccount.opening_balance);
    balanceImpacts.push({
      accountId: targetAccount.id,
      accountName: targetAccount.name,
      before: currentOpening,
      after: currentOpening + delta,
      delta,
      isOpeningAdjustment: true,
    });
    impactSummary =
      delta === 0
        ? `Saldo ${targetAccount.name} tidak berubah.`
        : `Saldo awal tercatat ${targetAccount.name} menyesuaikan ${formatAmountCompactId(Math.abs(delta))}; saldo terkini tetap.`;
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
        amount: Number(existing.amount),
      },
      -1,
    );
    applyBalanceDelta(
      balances,
      {
        accountId: editValues.accountId,
        targetAccountId: nextTargetAccountId,
        type: editValues.type,
        amount: editValues.amount,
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
    impactSummary =
      balanceImpacts.length === 0
        ? "Saldo rekening tidak berubah."
        : balanceImpacts
            .map((item) =>
              item.delta > 0
                ? `Saldo ${item.accountName} bertambah ${formatAmountCompactId(item.delta)}.`
                : `Saldo ${item.accountName} berkurang ${formatAmountCompactId(Math.abs(item.delta))}.`,
            )
            .join(" ");
  }

  const changes: NonNullable<ChatActionPreview["changes"]> = [];
  const oldAmount = Number(existing.amount);
  if (oldAmount !== editValues.amount) {
    changes.push({
      label: "Nominal",
      before: formatAmountCompactId(oldAmount),
      after: formatAmountCompactId(editValues.amount),
    });
  }
  if (existing.title !== editValues.title.trim()) {
    changes.push({
      label: "Catatan",
      before: existing.title,
      after: editValues.title.trim(),
    });
  }
  if (existing.type !== editValues.type) {
    changes.push({
      label: "Jenis",
      before: TRANSACTION_TYPE_LABEL[existing.type],
      after: TRANSACTION_TYPE_LABEL[editValues.type],
    });
  }
  if (existing.account_id !== editValues.accountId) {
    changes.push({
      label: "Rekening",
      before: existing.account_name,
      after: targetAccount.name,
    });
  }
  const oldCat = `${CATEGORY_GROUPS[existing.category_group].label} · ${existing.sub_category}`;
  const newCat = `${CATEGORY_GROUPS[editValues.categoryGroup].label} · ${editValues.subCategory}`;
  if (oldCat !== newCat) {
    changes.push({ label: "Kategori", before: oldCat, after: newCat });
  }
  const oldDate = formatDisplayDate(existing.occurred_at);
  const newDate = formatDisplayDate(nextOccurredDate);
  if (oldDate !== newDate) {
    changes.push({ label: "Tanggal", before: oldDate, after: newDate });
  }

  return {
    actionType: "transaction.update",
    payload: {
      transactionId: existing.id,
      ...editValues,
    },
    preview: {
      heading: "Tinjau perubahan transaksi",
      amount: editValues.amount,
      transactionType: editValues.type,
      title: editValues.title.trim(),
      note: editValues.note?.trim() || undefined,
      accountId: targetAccount.id,
      accountName: targetAccount.name,
      categoryGroup: editValues.categoryGroup,
      subCategory: editValues.subCategory,
      categoryLabel: newCat,
      occurredAt: editValues.occurredAt,
      displayDate: newDate,
      impactSummary,
      balanceImpacts,
      changes,
      isIncludedOpeningExpense: isIncludedOpening,
      destructive: false,
      confirmLabel: "Simpan perubahan",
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
