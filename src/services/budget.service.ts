import {
  computeMonthlyBudget,
  computePlannerOverview,
} from "@/data/budgetLedger.mock";
import { ledgerStore } from "@/data/ledger.mock";
import type {
  BudgetConfigureFormData,
  PlannerDepositFormData,
  PlannerFormData,
  PlannerUseFormData,
} from "@/schemas/budget.schema";
import type {
  BudgetMonthlyResponse,
  PlannerItem,
  PlannerOverviewResponse,
  Transaction,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  getReferenceNow,
  resolveTransactionDateLabels,
} from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

export const budgetService = {
  getMonthlyBudget: async (
    mode: WorkspaceMode = "household",
    signal?: AbortSignal,
  ): Promise<BudgetMonthlyResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<BudgetMonthlyResponse>(
        "/api/v1/budgets/monthly",
        { baseURL: "/", signal },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      return computeMonthlyBudget();
    }

    const response = await apiClient.get<BudgetMonthlyResponse>(
      "/budgets/monthly",
      { signal },
    );
    return response.data;
  },

  configureBudget: async (
    payload: BudgetConfigureFormData,
    mode: WorkspaceMode = "household",
  ): Promise<BudgetMonthlyResponse> => {
    if (mode === "household") {
      const response = await apiClient.put<BudgetMonthlyResponse>(
        "/api/v1/budgets/monthly",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      if (payload.totalLimit !== undefined)
        ledgerStore.budgetTotalLimit = payload.totalLimit;
      ledgerStore.budgetLimits.operasional = payload.operasional;
      ledgerStore.budgetLimits.cicilan = payload.cicilan;
      ledgerStore.budgetLimits.pendidikan = payload.pendidikan;
      ledgerStore.budgetLimits.saving = payload.saving;

      return computeMonthlyBudget();
    }

    const response = await apiClient.put<BudgetMonthlyResponse>(
      "/budgets/monthly",
      payload,
    );
    return response.data;
  },

  getPlannerOverview: async (
    mode: WorkspaceMode = "household",
  ): Promise<PlannerOverviewResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<PlannerOverviewResponse>(
        "/api/v1/budgets/planners",
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      return computePlannerOverview();
    }

    const response =
      await apiClient.get<PlannerOverviewResponse>("/budgets/planners");
    return response.data;
  },

  createPlanner: async (
    payload: PlannerFormData,
    mode: WorkspaceMode = "household",
  ): Promise<PlannerItem> => {
    if (mode === "household") {
      const response = await apiClient.post<PlannerItem>(
        "/api/v1/budgets/planners",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const created: PlannerItem = {
        id: `plan-${Date.now()}`,
        name: payload.name.trim(),
        description: payload.description.trim(),
        iconKey: payload.iconKey,
        currentAmount: 0,
        targetAmount: payload.targetAmount,
        targetMonthLabel: payload.targetMonthLabel.trim(),
        monthsRemaining: payload.monthsRemaining,
        note: payload.note?.trim() || undefined,
      };
      ledgerStore.planners.push(created);
      return created;
    }

    const response = await apiClient.post<PlannerItem>(
      "/budgets/planners",
      payload,
    );
    return response.data;
  },

  updatePlanner: async (
    plannerId: string,
    payload: PlannerFormData,
    mode: WorkspaceMode = "household",
  ): Promise<PlannerItem> => {
    if (mode === "household") {
      const response = await apiClient.patch<PlannerItem>(
        `/api/v1/budgets/planners/${plannerId}`,
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.planners.findIndex(
        (item) => item.id === plannerId,
      );
      if (index === -1) {
        throw new Error("Target planner tidak ditemukan");
      }

      const existing = ledgerStore.planners[index];
      const updated: PlannerItem = {
        ...existing,
        name: payload.name.trim(),
        description: payload.description.trim(),
        iconKey: payload.iconKey,
        targetAmount: payload.targetAmount,
        targetMonthLabel: payload.targetMonthLabel.trim(),
        monthsRemaining: payload.monthsRemaining,
        note: payload.note?.trim() || undefined,
      };
      ledgerStore.planners[index] = updated;
      return updated;
    }

    const response = await apiClient.patch<PlannerItem>(
      `/budgets/planners/${plannerId}`,
      payload,
    );
    return response.data;
  },

  deletePlanner: async (
    plannerId: string,
    mode: WorkspaceMode = "household",
  ): Promise<void> => {
    if (mode === "household") {
      await apiClient.delete(`/api/v1/budgets/planners/${plannerId}`, {
        baseURL: "/",
      });
      return;
    }
    if (canUseMock(mode)) {
      const index = ledgerStore.planners.findIndex(
        (item) => item.id === plannerId,
      );
      if (index === -1) {
        throw new Error("Target planner tidak ditemukan");
      }
      ledgerStore.planners.splice(index, 1);
      return;
    }

    await apiClient.delete(`/budgets/planners/${plannerId}`);
  },

  depositPlanner: async (
    plannerId: string,
    payload: PlannerDepositFormData,
    mode: WorkspaceMode = "household",
  ): Promise<{ planner: PlannerItem; transaction: Transaction }> => {
    if (mode === "household") {
      const response = await apiClient.post<{
        planner: PlannerItem;
        transaction: Transaction;
      }>(`/api/v1/budgets/planners/${plannerId}/deposit`, payload, {
        baseURL: "/",
      });
      return response.data;
    }
    if (canUseMock(mode)) {
      const planner = ledgerStore.planners.find(
        (item) => item.id === plannerId,
      );
      const sourceAccount = ledgerStore.accounts.find(
        (acc) => acc.id === payload.sourceAccountId,
      );
      const targetAccount = ledgerStore.accounts.find(
        (acc) => acc.id === payload.targetAccountId,
      );

      if (!planner || !sourceAccount || !targetAccount) {
        throw new Error("Target planner atau rekening tidak ditemukan");
      }
      if (sourceAccount.id === targetAccount.id) {
        throw new Error("Rekening sumber dan tujuan saving harus berbeda");
      }
      if (sourceAccount.balance < payload.amount) {
        throw new Error(`Saldo ${sourceAccount.name} tidak mencukupi`);
      }

      sourceAccount.balance -= payload.amount;
      targetAccount.balance += payload.amount;
      planner.currentAmount += payload.amount;

      const transaction: Transaction = {
        id: `tx-plan-${Date.now()}`,
        title: `Setor Planner · ${planner.name}`,
        merchant: targetAccount.name,
        amount: payload.amount,
        type: "transfer",
        categoryGroup: "saving",
        subCategory: "Target Planner",
        accountId: sourceAccount.id,
        accountName: sourceAccount.name,
        targetAccountId: targetAccount.id,
        targetAccountName: targetAccount.name,
        source: "manual",
        occurredAt: "2026-11-20T16:30:00+07:00",
        displayDate: "20 Nov 2026",
        displayTime: "16:30 WIB",
        note: `Alokasi budget Saving ke target ${planner.name}`,
        plannerId: planner.id,
      };

      ledgerStore.transactions.unshift(transaction);

      return { planner: { ...planner }, transaction };
    }

    const response = await apiClient.post<{
      planner: PlannerItem;
      transaction: Transaction;
    }>(`/budgets/planners/${plannerId}/deposit`, payload);
    return response.data;
  },

  spendPlanner: async (
    plannerId: string,
    payload: PlannerUseFormData,
    mode: WorkspaceMode = "household",
  ): Promise<{ planner: PlannerItem; transaction: Transaction }> => {
    if (mode === "household") {
      const response = await apiClient.post<{
        planner: PlannerItem;
        transaction: Transaction;
      }>(`/api/v1/budgets/planners/${plannerId}/use`, payload, {
        baseURL: "/",
      });
      return response.data;
    }
    if (canUseMock(mode)) {
      const plannerIndex = ledgerStore.planners.findIndex(
        (item) => item.id === plannerId,
      );
      const account = ledgerStore.accounts.find(
        (acc) => acc.id === payload.accountId,
      );
      if (plannerIndex === -1 || !account) {
        throw new Error("Target planner atau rekening tidak ditemukan");
      }
      const occurredDate = new Date(payload.occurredAt);
      if (Number.isNaN(occurredDate.getTime())) {
        throw new Error("Tanggal penggunaan tidak valid");
      }
      if (occurredDate.getTime() > getReferenceNow().getTime()) {
        throw new Error("Tanggal penggunaan tidak boleh di masa depan");
      }

      const planner = ledgerStore.planners[plannerIndex];
      const amount = Math.round(payload.amount);
      if (planner.currentAmount < amount) {
        throw new Error("Dana terkumpul pada planner tidak mencukupi");
      }
      if (account.balance < amount) {
        throw new Error(`Saldo ${account.name} tidak mencukupi`);
      }

      account.balance -= amount;
      planner.currentAmount -= amount;
      const snapshot = { ...planner };
      if (payload.archiveAfterUse && planner.currentAmount === 0) {
        ledgerStore.planners.splice(plannerIndex, 1);
      }

      const trimmedNote = payload.note?.trim();
      const title = trimmedNote || `Pakai Planner · ${snapshot.name}`;
      const note = trimmedNote
        ? `Dana Planner ${snapshot.name} · ${trimmedNote}`
        : `Penggunaan dana target ${snapshot.name} (di luar budget bulanan)`;
      const transaction: Transaction = {
        id: `tx-plan-use-${Date.now()}`,
        title,
        merchant: snapshot.name,
        amount,
        type: "expense",
        categoryGroup: payload.categoryGroup,
        subCategory: payload.subCategory,
        accountId: account.id,
        accountName: account.name,
        source: "manual",
        occurredAt: payload.occurredAt,
        note,
        plannerId: snapshot.id,
        ...resolveTransactionDateLabels(payload.occurredAt),
      };
      ledgerStore.transactions.unshift(transaction);

      return { planner: snapshot, transaction };
    }

    const response = await apiClient.post<{
      planner: PlannerItem;
      transaction: Transaction;
    }>(`/budgets/planners/${plannerId}/use`, payload);
    return response.data;
  },
};
