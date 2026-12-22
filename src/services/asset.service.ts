import { ledgerStore } from "@/data/ledger.mock";
import type {
  AccountFormData,
  TransferAssetFormData,
} from "@/schemas/asset.schema";
import type {
  Account,
  AssetOverviewResponse,
  Transaction,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import { calculateNetWorth, resolveQuickDate } from "@/utils/cashflow";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

const sumByKind = (
  accounts: readonly Account[],
  kind: Account["kind"],
): number =>
  accounts
    .filter((acc) => acc.includeInNetWorth && acc.kind === kind)
    .reduce((sum, acc) => sum + acc.balance, 0);

export const assetService = {
  getOverview: async (
    mode: WorkspaceMode = "household",
    signal?: AbortSignal,
  ): Promise<AssetOverviewResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<AssetOverviewResponse>(
        "/api/v1/assets",
        { baseURL: "/", signal },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const accounts = [...ledgerStore.accounts];
      return {
        totalNetWorth: calculateNetWorth(accounts),
        includedCount: accounts.filter((acc) => acc.includeInNetWorth).length,
        bankTotal: sumByKind(accounts, "bank"),
        investmentTotal: sumByKind(accounts, "investment"),
        ewalletTotal: sumByKind(accounts, "ewallet"),
        cashTotal: sumByKind(accounts, "cash"),
        otherTotal: sumByKind(accounts, "other"),
        accounts,
      };
    }

    const response = await apiClient.get<AssetOverviewResponse>("/assets", {
      signal,
    });
    return response.data;
  },

  createAccount: async (
    payload: AccountFormData,
    mode: WorkspaceMode = "household",
  ): Promise<Account> => {
    if (mode === "household") {
      const response = await apiClient.post<Account>(
        "/api/v1/accounts",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const created: Account = {
        id: `${payload.kind}-${Date.now()}`,
        name: payload.name.trim(),
        shortCode: payload.shortCode.trim().toUpperCase(),
        subtitle: payload.subtitle.trim(),
        kind: payload.kind,
        badgeColor: payload.badgeColor,
        balance: payload.balance,
        includeInNetWorth: payload.includeInNetWorth,
      };
      ledgerStore.accounts.push(created);

      if (payload.balance > 0) {
        const tx: Transaction = {
          id: `tx-acc-${Date.now()}`,
          title: `Saldo Awal · ${created.name}`,
          merchant: created.name,
          amount: payload.balance,
          type: "income",
          categoryGroup: "saving",
          subCategory: "Saldo Awal",
          accountId: created.id,
          accountName: created.name,
          source: "manual",
          occurredAt: "2026-11-20T12:00:00+07:00",
          displayDate: "20 Nov 2026",
          displayTime: "12:00 WIB",
          note: "Registrasi akun & saldo awal",
        };
        ledgerStore.transactions.unshift(tx);
      }

      return created;
    }

    const response = await apiClient.post<Account>("/accounts", payload);
    return response.data;
  },

  updateAccount: async (
    id: string,
    payload: AccountFormData,
    mode: WorkspaceMode = "household",
  ): Promise<Account> => {
    if (mode === "household") {
      const response = await apiClient.put<Account>(
        `/api/v1/accounts/${id}`,
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.accounts.findIndex((acc) => acc.id === id);
      if (index === -1) {
        throw new Error("Akun tidak ditemukan");
      }
      const updated: Account = {
        ...ledgerStore.accounts[index],
        kind: payload.kind,
        name: payload.name.trim(),
        shortCode: payload.shortCode.trim().toUpperCase(),
        subtitle: payload.subtitle.trim(),
        badgeColor: payload.badgeColor,
        balance: payload.balance,
        includeInNetWorth: payload.includeInNetWorth,
      };
      ledgerStore.accounts[index] = updated;
      return updated;
    }

    const response = await apiClient.put<Account>(`/accounts/${id}`, payload);
    return response.data;
  },

  deleteAccount: async (
    id: string,
    mode: WorkspaceMode = "household",
  ): Promise<{ id: string }> => {
    if (mode === "household") {
      const response = await apiClient.delete<{ id: string }>(
        `/api/v1/accounts/${id}`,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.accounts.findIndex((acc) => acc.id === id);
      if (index === -1) {
        throw new Error("Akun tidak ditemukan");
      }
      ledgerStore.accounts.splice(index, 1);
      return { id };
    }

    const response = await apiClient.delete<{ id: string }>(`/accounts/${id}`);
    return response.data;
  },

  transfer: async (
    payload: TransferAssetFormData,
    mode: WorkspaceMode = "household",
  ): Promise<Transaction> => {
    if (mode === "household") {
      const response = await apiClient.post<Transaction>(
        "/api/v1/assets/transfer",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const from = ledgerStore.accounts.find(
        (acc) => acc.id === payload.fromAccountId,
      );
      const to = ledgerStore.accounts.find(
        (acc) => acc.id === payload.toAccountId,
      );

      if (!from || !to) {
        throw new Error("Rekening sumber atau tujuan tidak ditemukan");
      }
      if (from.balance < payload.amount) {
        throw new Error(`Saldo ${from.name} tidak mencukupi`);
      }

      from.balance -= payload.amount;
      to.balance += payload.amount;

      const isSavingTarget =
        to.kind === "investment" || to.id === "bank-jenius";
      const occurredAt = payload.occurredAt ?? "2026-11-20T14:00:00+07:00";
      const matchedDate = resolveQuickDate(occurredAt);

      const created: Transaction = {
        id: `tx-trf-${Date.now()}`,
        title: `Transfer · ${from.name} → ${to.name}`,
        merchant: to.name,
        amount: payload.amount,
        type: "transfer",
        categoryGroup: isSavingTarget ? "saving" : "operasional",
        subCategory: isSavingTarget ? "Investasi" : "Transfer Aset",
        accountId: from.id,
        accountName: from.name,
        targetAccountId: to.id,
        targetAccountName: to.name,
        source: "manual",
        occurredAt,
        displayDate: matchedDate.displayDate,
        displayTime: matchedDate.displayTime,
        note: payload.note?.trim() || "Mutasi internal antar aset",
      };

      ledgerStore.transactions.unshift(created);
      return created;
    }

    const response = await apiClient.post<Transaction>(
      "/assets/transfer",
      payload,
    );
    return response.data;
  },
};
