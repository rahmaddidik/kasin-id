import { CATEGORY_GROUPS } from "@/constants/categories";
import { ledgerStore } from "@/data/ledger.mock";
import type {
  BudgetMonthlyResponse,
  CategoryBudgetDetail,
  CategoryGroupKey,
  PlannerAccountAllocation,
  PlannerOverviewResponse,
  SubCategoryBudgetItem,
  Transaction,
} from "@/types/domain";
import {
  calculateCategorySummary,
  calculatePeriodCashflow,
  filterTransactionsByPeriod,
} from "@/utils/cashflow";
import {
  type RawPlannerAllocation,
  reconcilePlannerAllocations,
} from "@/utils/plannerAllocations";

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
      (tx) =>
        tx.categoryGroup === "cicilan" &&
        tx.type === "expense" &&
        !tx.plannerId,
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
      ? tx.categoryGroup === "saving" &&
        (tx.type === "transfer" || (tx.type === "expense" && !tx.plannerId))
      : tx.categoryGroup === key && tx.type === "expense" && !tx.plannerId,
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

export const computeMonthlyBudget = (): BudgetMonthlyResponse => {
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

  const safeDailyLimit = Math.max(
    Math.round((totalLimit - totalRealized) / SAFE_REMAINING_DAYS),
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

const computeMockAllocations = (
  plannerId: string,
  currentAmount: number,
): PlannerAccountAllocation[] | undefined => {
  const byAccount = new Map<string, number>();
  for (const tx of ledgerStore.transactions) {
    if (tx.plannerId !== plannerId) continue;
    if (tx.type === "transfer" && tx.targetAccountId) {
      byAccount.set(
        tx.targetAccountId,
        (byAccount.get(tx.targetAccountId) ?? 0) + tx.amount,
      );
    } else if (tx.type === "expense") {
      byAccount.set(
        tx.accountId,
        (byAccount.get(tx.accountId) ?? 0) - tx.amount,
      );
    }
  }
  const rawEntries: RawPlannerAllocation[] = [];
  for (const [accountId, netAmount] of byAccount.entries()) {
    if (netAmount <= 0) continue;
    const account = ledgerStore.accounts.find((acc) => acc.id === accountId);
    if (!account) continue;
    rawEntries.push({
      accountId,
      accountName: account.name,
      netAmount,
      accountBalance: account.balance,
    });
  }
  return reconcilePlannerAllocations(currentAmount, rawEntries);
};

export const computePlannerOverview = (): PlannerOverviewResponse => {
  const planners = ledgerStore.planners.map((item) => ({
    ...item,
    accountAllocations: computeMockAllocations(item.id, item.currentAmount),
  }));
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
