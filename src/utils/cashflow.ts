import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import type {
  Account,
  CategoryGroupKey,
  CategorySummaryItem,
  PeriodScope,
  Transaction,
  TransactionGroup,
} from "@/types/domain";
import {
  addDays,
  formatDisplayDate,
  formatIsoDate,
  formatShortMonthYear,
  getReferenceNow,
  resolveTransactionDateLabels,
} from "./dateFormat";

export const resolveQuickDate = (
  occurredAt: string,
): { displayDate: string; displayTime: string } =>
  resolveTransactionDateLabels(occurredAt);

export const calculateNetWorth = (accounts: readonly Account[]): number =>
  accounts
    .filter((account) => account.includeInNetWorth)
    .reduce((sum, account) => sum + account.balance, 0);

export const filterTransactionsByPeriod = (
  transactions: readonly Transaction[],
  period: PeriodScope,
  referenceDate: Date = getReferenceNow(),
): Transaction[] => {
  const todayStr = formatIsoDate(referenceDate);

  if (period === "day") {
    return transactions.filter((tx) => tx.occurredAt.startsWith(todayStr));
  }
  if (period === "week") {
    const weekStartStr = formatIsoDate(addDays(referenceDate, -6));
    return transactions.filter((tx) => {
      const datePart = tx.occurredAt.slice(0, 10);
      return datePart >= weekStartStr && datePart <= todayStr;
    });
  }
  if (period === "month") {
    const monthPrefix = todayStr.slice(0, 7);
    return transactions.filter((tx) => tx.occurredAt.startsWith(monthPrefix));
  }
  const yearPrefix = todayStr.slice(0, 4);
  return transactions.filter((tx) => tx.occurredAt.startsWith(yearPrefix));
};

export const calculatePeriodCashflow = (
  transactions: readonly Transaction[],
  period: PeriodScope,
  referenceDate: Date = getReferenceNow(),
): {
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  surplusPercent: number;
} => {
  const scoped = filterTransactionsByPeriod(
    transactions,
    period,
    referenceDate,
  );

  const totalIncome = scoped
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = scoped
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const netCashflow = totalIncome - totalExpense;
  const surplusPercent =
    totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;

  return { totalIncome, totalExpense, netCashflow, surplusPercent };
};

export const formatCashflowStatusPill = (
  netCashflow: number,
  totalIncome: number,
  surplusPercent: number,
): { label: string; tone: "success" | "error" | "neutral" } => {
  if (netCashflow < 0) {
    return {
      label: totalIncome > 0 ? `Defisit ${surplusPercent}%` : "Defisit",
      tone: "error",
    };
  }
  if (totalIncome === 0) {
    return {
      label: "Seimbang",
      tone: "neutral",
    };
  }
  return {
    label: `Surplus +${surplusPercent}%`,
    tone: "success",
  };
};

export const calculateCategorySummary = (
  transactions: readonly Transaction[],
  limits: Readonly<Record<CategoryGroupKey, number>>,
  referenceDate: Date = getReferenceNow(),
  options?: { includePlannerExpenses?: boolean },
): CategorySummaryItem[] => {
  const includePlannerExpenses = options?.includePlannerExpenses ?? false;
  const monthScoped = filterTransactionsByPeriod(
    transactions,
    "month",
    referenceDate,
  );

  return CATEGORY_GROUP_KEYS.map((key) => {
    const spent = monthScoped
      .filter((tx) => {
        if (!includePlannerExpenses && tx.type === "expense" && tx.plannerId) {
          return false;
        }
        return key === "saving"
          ? tx.categoryGroup === "saving" &&
              (tx.type === "transfer" || tx.type === "expense")
          : tx.categoryGroup === key && tx.type === "expense";
      })
      .reduce((sum, tx) => sum + tx.amount, 0);

    const limit = limits[key];
    const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;

    return {
      key,
      label: CATEGORY_GROUPS[key].label,
      spent,
      limit,
      percentage,
    };
  });
};

export const groupTransactionsByTimeline = (
  transactions: readonly Transaction[],
  referenceDate: Date = getReferenceNow(),
): TransactionGroup[] => {
  const todayStr = formatIsoDate(referenceDate);
  const weekStartStr = formatIsoDate(addDays(referenceDate, -6));
  const monthPrefix = todayStr.slice(0, 7);
  const bucketMap = new Map<
    string,
    { label: string; transactions: Transaction[] }
  >();

  for (const tx of transactions) {
    const datePart = tx.occurredAt.slice(0, 10);
    let key: string;
    let label: string;

    if (datePart === todayStr) {
      key = "today";
      label = `HARI INI · ${formatDisplayDate(referenceDate).toUpperCase()}`;
    } else if (datePart >= weekStartStr && datePart < todayStr) {
      key = "week";
      label = "MINGGU INI";
    } else if (datePart.startsWith(monthPrefix)) {
      key = "early";
      label = `BULAN ${formatShortMonthYear(referenceDate).toUpperCase()}`;
    } else {
      key = datePart.slice(0, 7);
      const parsed = new Date(`${datePart}T12:00:00+07:00`);
      label = Number.isNaN(parsed.getTime())
        ? key
        : formatShortMonthYear(parsed).toUpperCase();
    }

    const existing = bucketMap.get(key);
    if (existing) {
      existing.transactions.push(tx);
    } else {
      bucketMap.set(key, { label, transactions: [tx] });
    }
  }

  return Array.from(bucketMap.entries()).map(([key, value]) => {
    const netAmount = value.transactions.reduce((sum, tx) => {
      if (tx.type === "income") return sum + tx.amount;
      if (tx.type === "expense") return sum - tx.amount;
      return sum;
    }, 0);

    return {
      key,
      label: value.label,
      count: value.transactions.length,
      netAmount,
      transactions: value.transactions,
    };
  });
};
