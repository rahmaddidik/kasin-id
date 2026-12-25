import type { PlannerAccountAllocation } from "@/types/domain";

export interface RawPlannerAllocation {
  accountId: string;
  accountName: string;
  netAmount: number;
  accountBalance: number;
}

export const reconcilePlannerAllocations = (
  currentAmount: number,
  entries: readonly RawPlannerAllocation[],
): PlannerAccountAllocation[] | undefined => {
  if (currentAmount <= 0) {
    return undefined;
  }

  const clamped = entries
    .map((entry) => ({
      accountId: entry.accountId,
      accountName: entry.accountName,
      amount: Math.min(entry.netAmount, Math.max(entry.accountBalance, 0)),
    }))
    .filter((item) => item.amount > 0)
    .sort(
      (a, b) =>
        b.amount - a.amount || a.accountName.localeCompare(b.accountName),
    );

  if (clamped.length === 0) {
    return undefined;
  }

  const total = clamped.reduce((sum, item) => sum + item.amount, 0);
  if (total <= currentAmount) {
    return clamped;
  }

  if (clamped.length === 1) {
    return [{ ...clamped[0], amount: currentAmount }];
  }

  return undefined;
};
