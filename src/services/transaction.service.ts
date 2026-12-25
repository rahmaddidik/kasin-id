import { DEMO_USER } from "@/data/demo.mock";
import { ledgerStore } from "@/data/ledger.mock";
import type { TransactionEditFormData } from "@/schemas/transaction.schema";
import type {
  Account,
  AiDraftTransaction,
  CategoryGroupKey,
  Transaction,
  TransactionListParams,
  TransactionListResponse,
  TransactionType,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  groupTransactionsByTimeline,
  resolveQuickDate,
} from "@/utils/cashflow";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

export interface ManualTransactionPayload {
  type: Extract<TransactionType, "expense" | "income">;
  amount: number;
  categoryGroup: CategoryGroupKey;
  subCategory: string;
  accountId: string;
  occurredAt: string;
  note?: string;
}

const resolveDisplayDate = (occurredAt: string) => resolveQuickDate(occurredAt);

const applyBalanceImpact = (
  accounts: Account[],
  tx: Pick<Transaction, "accountId" | "targetAccountId" | "type" | "amount">,
  direction: 1 | -1,
) => {
  const account = accounts.find((item) => item.id === tx.accountId);
  if (account) {
    if (tx.type === "income") {
      account.balance += tx.amount * direction;
    } else {
      account.balance -= tx.amount * direction;
    }
  }
  if (tx.type === "transfer" && tx.targetAccountId) {
    const targetAccount = accounts.find(
      (item) => item.id === tx.targetAccountId,
    );
    if (targetAccount) {
      targetAccount.balance += tx.amount * direction;
    }
  }
};

export const transactionService = {
  list: async (
    params: TransactionListParams,
    mode: WorkspaceMode = "household",
  ): Promise<TransactionListResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<TransactionListResponse>(
        "/api/v1/transactions",
        { baseURL: "/", params },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const search = params.search?.trim().toLowerCase() ?? "";
      const sorted = [...ledgerStore.transactions].sort((a, b) =>
        b.occurredAt.localeCompare(a.occurredAt),
      );

      const filtered = sorted.filter((tx) => {
        if (
          params.categoryGroup &&
          params.categoryGroup !== "all" &&
          tx.categoryGroup !== params.categoryGroup
        ) {
          return false;
        }
        if (params.type && params.type !== "all" && tx.type !== params.type) {
          return false;
        }
        if (
          params.accountId &&
          params.accountId !== "all" &&
          tx.accountId !== params.accountId
        ) {
          return false;
        }
        if (
          params.source &&
          params.source !== "all" &&
          tx.source !== params.source
        ) {
          return false;
        }
        if (search) {
          const hay = [
            tx.title,
            tx.merchant,
            tx.subCategory,
            tx.accountName,
            tx.note ?? "",
          ]
            .join(" ")
            .toLowerCase();
          return hay.includes(search);
        }
        return true;
      });

      const totalIncome = filtered
        .filter((tx) => tx.type === "income")
        .reduce((sum, tx) => sum + tx.amount, 0);
      const totalExpense = filtered
        .filter((tx) => tx.type === "expense")
        .reduce((sum, tx) => sum + tx.amount, 0);

      return {
        periodLabel: `Nov 2026 · ${filtered.length} Tx`,
        totalCount: filtered.length,
        totalIncome,
        totalExpense,
        groups: groupTransactionsByTimeline(filtered),
        items: filtered,
      };
    }

    const response = await apiClient.get<TransactionListResponse>(
      "/transactions",
      { params },
    );
    return response.data;
  },

  detail: async (
    id: string,
    mode: WorkspaceMode = "household",
  ): Promise<Transaction> => {
    if (mode === "household") {
      const response = await apiClient.get<Transaction>(
        `/api/v1/transactions/${id}`,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const found = ledgerStore.transactions.find((item) => item.id === id);
      if (!found) {
        throw new Error("Transaksi tidak ditemukan");
      }
      return {
        ...found,
        createdByName: found.createdByName ?? DEMO_USER.fullname,
      };
    }

    const response = await apiClient.get<Transaction>(`/transactions/${id}`);
    return response.data;
  },

  update: async (
    id: string,
    payload: TransactionEditFormData,
    mode: WorkspaceMode = "household",
  ): Promise<Transaction> => {
    if (mode === "household") {
      const response = await apiClient.put<Transaction>(
        `/api/v1/transactions/${id}`,
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.transactions.findIndex(
        (item) => item.id === id,
      );
      if (index === -1) {
        throw new Error("Transaksi tidak ditemukan");
      }

      const previous = ledgerStore.transactions[index];
      if (previous.debtId) {
        throw new Error(
          "Pembayaran cicilan tidak dapat diubah dari riwayat transaksi",
        );
      }
      if (previous.plannerId) {
        throw new Error(
          "Transaksi planner tidak dapat diubah dari riwayat transaksi",
        );
      }
      applyBalanceImpact(ledgerStore.accounts, previous, -1);

      const nextTargetAccountId =
        payload.type === "transfer" ? previous.targetAccountId : undefined;
      const nextTargetAccountName =
        payload.type === "transfer" ? previous.targetAccountName : undefined;

      applyBalanceImpact(
        ledgerStore.accounts,
        {
          accountId: payload.accountId,
          targetAccountId: nextTargetAccountId,
          type: payload.type,
          amount: payload.amount,
        },
        1,
      );

      const targetAccount = ledgerStore.accounts.find(
        (acc) => acc.id === payload.accountId,
      );
      const dateLabels =
        payload.occurredAt !== previous.occurredAt
          ? resolveDisplayDate(payload.occurredAt)
          : {
              displayDate: previous.displayDate,
              displayTime: previous.displayTime,
            };

      const updated: Transaction = {
        ...previous,
        createdByName: previous.createdByName ?? DEMO_USER.fullname,
        title: payload.title,
        merchant: payload.title,
        amount: payload.amount,
        type: payload.type,
        categoryGroup: payload.categoryGroup,
        subCategory: payload.subCategory,
        accountId: payload.accountId,
        accountName: targetAccount?.name ?? previous.accountName,
        targetAccountId: nextTargetAccountId,
        targetAccountName: nextTargetAccountName,
        occurredAt: payload.occurredAt,
        displayDate: dateLabels.displayDate,
        displayTime: dateLabels.displayTime,
        note: payload.note,
      };

      ledgerStore.transactions[index] = updated;
      return updated;
    }

    const response = await apiClient.put<Transaction>(
      `/transactions/${id}`,
      payload,
    );
    return response.data;
  },

  remove: async (
    id: string,
    mode: WorkspaceMode = "household",
  ): Promise<{ id: string; deleted: boolean }> => {
    if (mode === "household") {
      const response = await apiClient.delete<{ id: string; deleted: boolean }>(
        `/api/v1/transactions/${id}`,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.transactions.findIndex(
        (item) => item.id === id,
      );
      if (index === -1) {
        throw new Error("Transaksi tidak ditemukan");
      }
      const removed = ledgerStore.transactions[index];
      if (removed.debtId || removed.plannerId) {
        throw new Error(
          "Transaksi cicilan atau planner belum dapat dihapus dari sini",
        );
      }
      applyBalanceImpact(ledgerStore.accounts, removed, -1);
      ledgerStore.transactions.splice(index, 1);
      return { id, deleted: true };
    }

    const response = await apiClient.delete<{ id: string; deleted: boolean }>(
      `/transactions/${id}`,
    );
    return response.data;
  },

  listAccounts: async (
    mode: WorkspaceMode = "household",
  ): Promise<Account[]> => {
    if (mode === "household") {
      const response = await apiClient.get<Account[]>("/api/v1/accounts", {
        baseURL: "/",
      });
      return response.data;
    }
    if (canUseMock(mode)) {
      return [...ledgerStore.accounts];
    }

    const response = await apiClient.get<Account[]>("/accounts");
    return response.data;
  },

  createManual: async (
    payload: ManualTransactionPayload,
    mode: WorkspaceMode = "household",
  ): Promise<Transaction> => {
    if (mode === "household") {
      const response = await apiClient.post<Transaction>(
        "/api/v1/transactions",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const account = ledgerStore.accounts.find(
        (acc) => acc.id === payload.accountId,
      );
      if (!account) {
        throw new Error("Rekening tidak ditemukan");
      }
      if (payload.type === "expense" && account.balance < payload.amount) {
        throw new Error(`Saldo ${account.name} tidak mencukupi`);
      }

      applyBalanceImpact(
        ledgerStore.accounts,
        {
          accountId: account.id,
          type: payload.type,
          amount: payload.amount,
        },
        1,
      );

      const { displayDate, displayTime } = resolveDisplayDate(
        payload.occurredAt,
      );
      const label = payload.note?.trim() || payload.subCategory;

      const created: Transaction = {
        id: `tx-man-${Date.now()}`,
        title: label,
        merchant: label,
        amount: payload.amount,
        type: payload.type,
        categoryGroup: payload.categoryGroup,
        subCategory: payload.subCategory,
        accountId: account.id,
        accountName: account.name,
        source: "manual",
        occurredAt: payload.occurredAt,
        displayDate,
        displayTime,
        note: payload.note?.trim() || undefined,
      };

      ledgerStore.transactions.unshift(created);
      return created;
    }

    const response = await apiClient.post<Transaction>(
      "/transactions",
      payload,
    );
    return response.data;
  },

  createBatchFromAi: async (
    drafts: readonly AiDraftTransaction[],
    mode: WorkspaceMode = "household",
  ): Promise<Transaction[]> => {
    if (mode === "household") {
      return (
        await apiClient.post<Transaction[]>(
          "/api/v1/transactions/batch",
          { drafts },
          { baseURL: "/" },
        )
      ).data;
    }
    if (drafts.length === 0) {
      throw new Error("Tidak ada transaksi untuk disimpan");
    }

    if (canUseMock(mode)) {
      const simulatedBalances = new Map(
        ledgerStore.accounts.map((acc) => [acc.id, acc.balance]),
      );

      for (const draft of drafts) {
        const sourceBalance = simulatedBalances.get(draft.accountId);
        if (sourceBalance === undefined) {
          throw new Error(`Rekening untuk "${draft.title}" tidak ditemukan`);
        }
        if (
          (draft.type === "expense" || draft.type === "transfer") &&
          sourceBalance < draft.amount
        ) {
          const accName =
            ledgerStore.accounts.find((a) => a.id === draft.accountId)?.name ??
            draft.accountId;
          throw new Error(
            `Saldo ${accName} tidak mencukupi untuk ${draft.title}`,
          );
        }
        if (draft.type === "income") {
          simulatedBalances.set(draft.accountId, sourceBalance + draft.amount);
        } else {
          simulatedBalances.set(draft.accountId, sourceBalance - draft.amount);
          if (draft.type === "transfer" && draft.targetAccountId) {
            const targetBal = simulatedBalances.get(draft.targetAccountId) ?? 0;
            simulatedBalances.set(
              draft.targetAccountId,
              targetBal + draft.amount,
            );
          }
        }
      }

      const createdList: Transaction[] = [];

      for (let i = drafts.length - 1; i >= 0; i -= 1) {
        const draft = drafts[i];
        const sourceAcc = ledgerStore.accounts.find(
          (a) => a.id === draft.accountId,
        );
        const targetAcc = draft.targetAccountId
          ? ledgerStore.accounts.find((a) => a.id === draft.targetAccountId)
          : undefined;

        if (!sourceAcc) continue;

        applyBalanceImpact(
          ledgerStore.accounts,
          {
            accountId: sourceAcc.id,
            targetAccountId: targetAcc?.id,
            type: draft.type,
            amount: draft.amount,
          },
          1,
        );

        const created: Transaction = {
          id: `tx-ai-${Date.now()}-${i}`,
          title: draft.title.trim(),
          merchant: draft.merchant.trim(),
          amount: draft.amount,
          type: draft.type,
          categoryGroup: draft.categoryGroup,
          subCategory: draft.subCategory,
          accountId: sourceAcc.id,
          accountName: sourceAcc.name,
          targetAccountId: targetAcc?.id,
          targetAccountName: targetAcc?.name,
          source: draft.source,
          occurredAt: draft.occurredAt,
          displayDate: draft.displayDate,
          displayTime: draft.displayTime,
          note: draft.note?.trim() || undefined,
          receiptFilename: draft.receiptFilename,
          ocrConfidence: draft.confidence,
          items: draft.items,
        };

        ledgerStore.transactions.unshift(created);
        createdList.unshift(created);
      }

      return createdList;
    }

    const response = await apiClient.post<Transaction[]>(
      "/transactions/batch",
      {
        drafts,
      },
    );
    return response.data;
  },
};
