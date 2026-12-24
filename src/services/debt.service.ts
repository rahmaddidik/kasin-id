import { DEBT_CATEGORY_LABELS } from "@/constants/categories";
import { ledgerStore } from "@/data/ledger.mock";
import type { DebtFormData, PayDebtFormData } from "@/schemas/asset.schema";
import type {
  DebtItem,
  DebtOverviewResponse,
  Transaction,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import { calculatePeriodCashflow } from "@/utils/cashflow";
import {
  buildIsoDateFromMonthKey,
  getDefaultFirstDueMonth,
  getReferenceNow,
} from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

export const debtService = {
  getOverview: async (
    mode: WorkspaceMode = "household",
  ): Promise<DebtOverviewResponse> => {
    if (mode === "household") {
      return (
        await apiClient.get<DebtOverviewResponse>("/api/v1/debts", {
          baseURL: "/",
        })
      ).data;
    }
    if (canUseMock(mode)) {
      const debts = ledgerStore.debts.map((debt) => ({
        ...debt,
        hasPayments: ledgerStore.transactions.some(
          (transaction) => transaction.debtId === debt.id,
        ),
      }));
      const totalRemainingDebt = debts.reduce(
        (sum, debt) => sum + debt.remainingPrincipal,
        0,
      );
      const totalMonthlyInstallment = debts
        .filter(
          (debt) =>
            debt.paidTenor < debt.totalTenor && debt.remainingPrincipal > 0,
        )
        .reduce((sum, debt) => sum + debt.monthlyInstallment, 0);
      const { totalIncome } = calculatePeriodCashflow(
        ledgerStore.transactions,
        "month",
      );
      const dtiRatioPercent =
        totalIncome > 0
          ? Number(((totalMonthlyInstallment / totalIncome) * 100).toFixed(1))
          : 0;
      const upcomingDue =
        debts.find((debt) => debt.paidTenor < debt.totalTenor) ?? null;

      return {
        totalRemainingDebt,
        totalMonthlyInstallment,
        monthlyIncome: totalIncome,
        dtiRatioPercent,
        upcomingDue,
        debts,
      };
    }

    const response = await apiClient.get<DebtOverviewResponse>("/debts");
    return response.data;
  },

  createDebt: async (
    payload: DebtFormData,
    mode: WorkspaceMode = "household",
  ): Promise<DebtItem> => {
    if (mode === "household") {
      return (
        await apiClient.post<DebtItem>("/api/v1/debts", payload, {
          baseURL: "/",
        })
      ).data;
    }
    if (canUseMock(mode)) {
      const created: DebtItem = {
        id: `debt-${Date.now()}`,
        name: payload.name.trim(),
        category: payload.category,
        monthlyInstallment: payload.monthlyInstallment,
        paidTenor: payload.paidTenor ?? 0,
        totalTenor: payload.totalTenor,
        remainingPrincipal:
          payload.monthlyInstallment *
          (payload.totalTenor - (payload.paidTenor ?? 0)),
        dueDay: payload.dueDay,
        dueDate:
          buildIsoDateFromMonthKey(
            payload.firstDueMonth ??
              getDefaultFirstDueMonth(payload.dueDay, getReferenceNow()),
            payload.dueDay,
          ) ?? undefined,
        dueLabel: `${payload.dueDay} Des`,
        defaultAccountId: payload.defaultAccountId,
        autoSyncBudget: payload.autoSyncBudget,
        currentPeriodPaid: Boolean(payload.currentPeriodPaid),
        firstDueMonth: payload.firstDueMonth,
      };
      ledgerStore.debts.push(created);

      if (payload.autoSyncBudget) {
        ledgerStore.budgetLimits.cicilan += payload.monthlyInstallment;
      }
      return created;
    }

    const response = await apiClient.post<DebtItem>("/debts", payload);
    return response.data;
  },

  updateDebt: async (
    id: string,
    payload: DebtFormData,
    mode: WorkspaceMode = "household",
  ): Promise<DebtItem> => {
    if (mode === "household") {
      return (
        await apiClient.put<DebtItem>(`/api/v1/debts/${id}`, payload, {
          baseURL: "/",
        })
      ).data;
    }
    if (canUseMock(mode)) {
      const debt = ledgerStore.debts.find((item) => item.id === id);
      if (!debt) throw new Error("Cicilan tidak ditemukan.");
      if (
        !ledgerStore.accounts.some(
          (account) => account.id === payload.defaultAccountId,
        )
      )
        throw new Error("Rekening tidak ditemukan.");
      const paidTenor = payload.paidTenor ?? debt.paidTenor;
      const hasPayments = ledgerStore.transactions.some(
        (transaction) => transaction.debtId === id,
      );
      if (hasPayments && paidTenor !== debt.paidTenor)
        throw new Error("Tenor terbayar sudah tercatat.");
      if (paidTenor > payload.totalTenor)
        throw new Error("Total tenor tidak boleh kurang dari tenor terbayar.");
      const previousLimit =
        debt.autoSyncBudget && debt.remainingPrincipal > 0
          ? debt.monthlyInstallment
          : 0;
      Object.assign(debt, payload, {
        paidTenor,
        remainingPrincipal:
          payload.monthlyInstallment * (payload.totalTenor - paidTenor),
        dueDate:
          buildIsoDateFromMonthKey(
            payload.firstDueMonth ??
              debt.firstDueMonth ??
              getDefaultFirstDueMonth(payload.dueDay, getReferenceNow()),
            payload.dueDay,
          ) ?? debt.dueDate,
        dueLabel: `${payload.dueDay} Des`,
        hasPayments,
        currentPeriodPaid: payload.currentPeriodPaid ?? debt.currentPeriodPaid,
        firstDueMonth: payload.firstDueMonth ?? debt.firstDueMonth,
      });
      const nextLimit =
        debt.autoSyncBudget && debt.remainingPrincipal > 0
          ? debt.monthlyInstallment
          : 0;
      ledgerStore.budgetLimits.cicilan = Math.max(
        0,
        ledgerStore.budgetLimits.cicilan - previousLimit + nextLimit,
      );
      return { ...debt };
    }
    return (await apiClient.put<DebtItem>(`/debts/${id}`, payload)).data;
  },

  deleteDebt: async (
    id: string,
    mode: WorkspaceMode = "household",
  ): Promise<{ id: string }> => {
    if (mode === "household") {
      return (
        await apiClient.delete<{ id: string }>(`/api/v1/debts/${id}`, {
          baseURL: "/",
        })
      ).data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.debts.findIndex((debt) => debt.id === id);
      if (index < 0) throw new Error("Cicilan tidak ditemukan.");
      const [debt] = ledgerStore.debts.splice(index, 1);
      if (debt.autoSyncBudget && debt.remainingPrincipal > 0) {
        ledgerStore.budgetLimits.cicilan = Math.max(
          0,
          ledgerStore.budgetLimits.cicilan - debt.monthlyInstallment,
        );
      }
      return { id };
    }
    return (await apiClient.delete<{ id: string }>(`/debts/${id}`)).data;
  },

  payDebt: async (
    debtId: string,
    payload: PayDebtFormData,
    mode: WorkspaceMode = "household",
  ): Promise<{ debt: DebtItem; transaction: Transaction }> => {
    if (mode === "household") {
      return (
        await apiClient.post<{ debt: DebtItem; transaction: Transaction }>(
          `/api/v1/debts/${debtId}/pay`,
          payload,
          { baseURL: "/" },
        )
      ).data;
    }
    if (canUseMock(mode)) {
      const debt = ledgerStore.debts.find((item) => item.id === debtId);
      const account = ledgerStore.accounts.find(
        (acc) => acc.id === payload.accountId,
      );
      if (!debt || !account) {
        throw new Error("Data cicilan atau rekening tidak ditemukan");
      }
      if (account.balance < debt.monthlyInstallment) {
        throw new Error(`Saldo ${account.name} tidak mencukupi`);
      }

      account.balance -= debt.monthlyInstallment;
      debt.paidTenor = Math.min(debt.paidTenor + 1, debt.totalTenor);
      debt.remainingPrincipal = Math.max(
        debt.remainingPrincipal - debt.monthlyInstallment,
        0,
      );

      const occurredAt =
        payload.cycleMode === "current_month"
          ? "2026-11-20T15:00:00+07:00"
          : "2026-12-01T08:00:00+07:00";

      const transaction: Transaction = {
        id: `tx-debt-${Date.now()}`,
        title: `Bayar ${debt.name}`,
        merchant: debt.name,
        amount: debt.monthlyInstallment,
        type: "expense",
        categoryGroup: "cicilan",
        subCategory: DEBT_CATEGORY_LABELS[debt.category],
        debtId: debt.id,
        accountId: account.id,
        accountName: account.name,
        source: "manual",
        occurredAt,
        displayDate:
          payload.cycleMode === "current_month" ? "20 Nov 2026" : "01 Des 2026",
        displayTime:
          payload.cycleMode === "current_month" ? "15:00 WIB" : "08:00 WIB",
        note: `Angsuran tenor ${debt.paidTenor}/${debt.totalTenor}`,
      };

      ledgerStore.transactions.unshift(transaction);
      return { debt, transaction };
    }

    const response = await apiClient.post<{
      debt: DebtItem;
      transaction: Transaction;
    }>(`/debts/${debtId}/pay`, payload);
    return response.data;
  },
};
