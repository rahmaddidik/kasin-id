import { CATEGORY_GROUPS } from "@/constants/categories";
import { ledgerStore } from "@/data/ledger.mock";
import type {
  BudgetConfigureFormData,
  PlannerDepositFormData,
  PlannerFormData,
} from "@/schemas/budget.schema";
import type {
  BudgetMonthlyResponse,
  CategoryBudgetDetail,
  CategoryGroupKey,
  PlannerItem,
  PlannerOverviewResponse,
  SubCategoryBudgetItem,
  Transaction,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  calculateCategorySummary,
  calculatePeriodCashflow,
  filterTransactionsByPeriod,
} from "@/utils/cashflow";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

const SAFE_REMAINING_DAYS = 10;

const getSubCategoryDisplayName = (
  key: CategoryGroupKey,
  subName: string,
): string => {
  if (key === "saving" && subName === "Dana Darurat") {
    return "Dana Darurat (Jenius)";
  }
  if (key === "saving" && subName === "Investasi") {
    return "Investment (Bibit)";
  }
  return subName;
};

const getMatchedDebtSpent = (
  debtName: string,
  monthCicilanTxs: readonly Transaction[],
): number => {
  const normalizedDebt = debtName.toLowerCase();
  return monthCicilanTxs
    .filter((tx) => {
      const normalizedSub = tx.subCategory.toLowerCase();
      return (
        normalizedSub === normalizedDebt ||
        normalizedDebt.includes(normalizedSub) ||
        normalizedSub.includes(normalizedDebt)
      );
    })
    .reduce((sum, tx) => sum + tx.amount, 0);
};

const buildCategorySubItems = (
  key: CategoryGroupKey,
  monthTxs: readonly Transaction[],
): SubCategoryBudgetItem[] => {
  if (key === "cicilan") {
    const cicilanTxs = monthTxs.filter(
      (tx) => tx.categoryGroup === "cicilan" && tx.type === "expense",
    );
    return ledgerStore.debts.map((debt) => {
      const spent = getMatchedDebtSpent(debt.name, cicilanTxs);
      const isPaid =
        spent >= debt.monthlyInstallment && debt.monthlyInstallment > 0;
      return {
        name: debt.name,
        spent,
        limit: debt.monthlyInstallment,
        statusLabel: isPaid ? "Lunas" : `Due tgl ${debt.dueDay}`,
      };
    });
  }

  const configuredSubs = [...CATEGORY_GROUPS[key].subCategories];
  const groupTxs = monthTxs.filter((tx) =>
    key === "saving"
      ? tx.categoryGroup === "saving" && tx.type === "transfer"
      : tx.categoryGroup === key && tx.type === "expense",
  );

  for (const tx of groupTxs) {
    if (!configuredSubs.includes(tx.subCategory)) {
      configuredSubs.push(tx.subCategory);
    }
  }

  return configuredSubs
    .map((subName) => {
      const spent = groupTxs
        .filter((tx) => tx.subCategory === subName)
        .reduce((sum, tx) => sum + tx.amount, 0);

      return {
        name: getSubCategoryDisplayName(key, subName),
        spent,
        limit: 0,
        statusLabel: undefined,
      };
    })
    .filter((item) => item.spent > 0);
};

const getMonthlyIncomeTotal = (): number => {
  const { totalIncome } = calculatePeriodCashflow(
    ledgerStore.transactions,
    "month",
  );
  return totalIncome;
};

const computeMonthlyBudget = (): BudgetMonthlyResponse => {
  const monthTxs = filterTransactionsByPeriod(
    ledgerStore.transactions,
    "month",
  );
  const summaryList = calculateCategorySummary(
    ledgerStore.transactions,
    ledgerStore.budgetLimits,
  );

  const categories: CategoryBudgetDetail[] = summaryList.map((summary) => {
    const subCategories = buildCategorySubItems(summary.key, monthTxs);

    return {
      key: summary.key,
      label: summary.label,
      code: CATEGORY_GROUPS[summary.key].code,
      spent: summary.spent,
      limit: summary.limit,
      percentage: summary.percentage,
      subCategories,
    };
  });

  const totalRealized = categories.reduce((sum, item) => sum + item.spent, 0);
  const totalLimit =
    ledgerStore.budgetTotalLimit ??
    categories.reduce((sum, item) => sum + item.limit, 0);
  const realizedPercent =
    totalLimit > 0 ? Math.round((totalRealized / totalLimit) * 100) : 0;

  const monthlyIncome = getMonthlyIncomeTotal();
  const unallocatedIncome = monthlyIncome - totalLimit;

  const nonSavingLimit = categories
    .filter((item) => item.key !== "saving")
    .reduce((sum, item) => sum + item.limit, 0);
  const nonSavingSpent = categories
    .filter((item) => item.key !== "saving")
    .reduce((sum, item) => sum + item.spent, 0);
  const safeDailyLimit = Math.max(
    Math.round((nonSavingLimit - nonSavingSpent) / SAFE_REMAINING_DAYS),
    0,
  );

  return {
    periodLabel: "November 2026",
    totalRealized,
    totalLimit,
    realizedPercent,
    monthlyIncome,
    unallocatedIncome,
    remainingDays: SAFE_REMAINING_DAYS,
    safeDailyLimit,
    categories,
  };
};

const computePlannerOverview = (): PlannerOverviewResponse => {
  const planners = ledgerStore.planners.map((item) => ({ ...item }));
  const totalCollected = planners.reduce(
    (sum, item) => sum + item.currentAmount,
    0,
  );
  const totalTarget = planners.reduce(
    (sum, item) => sum + item.targetAmount,
    0,
  );
  const overallPercent =
    totalTarget > 0 ? Math.round((totalCollected / totalTarget) * 100) : 0;

  const savingSummary = calculateCategorySummary(
    ledgerStore.transactions,
    ledgerStore.budgetLimits,
  ).find((item) => item.key === "saving");

  const savingRealized = savingSummary?.spent ?? 0;
  const savingLimit = savingSummary?.limit ?? ledgerStore.budgetLimits.saving;
  const savingAvailableQuota = Math.max(savingLimit - savingRealized, 0);

  return {
    totalCollected,
    totalTarget,
    overallPercent,
    savingRealized,
    savingLimit,
    savingAvailableQuota,
    planners,
  };
};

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
};
