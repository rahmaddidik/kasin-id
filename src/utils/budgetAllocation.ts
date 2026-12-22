import type { CategoryGroupKey } from "@/types/domain";
import { addMonths, formatShortMonthYear, getReferenceNow } from "./dateFormat";

export const DEFAULT_CATEGORY_WEIGHTS: Record<CategoryGroupKey, number> = {
  operasional: 0.42,
  cicilan: 0.25,
  pendidikan: 0.12,
  saving: 0.21,
};

export const computeCategoryWeights = (
  limits: Record<CategoryGroupKey, number>,
): Record<CategoryGroupKey, number> => {
  const total =
    limits.operasional + limits.cicilan + limits.pendidikan + limits.saving;
  if (total <= 0) {
    return { ...DEFAULT_CATEGORY_WEIGHTS };
  }
  return {
    operasional: limits.operasional / total,
    cicilan: limits.cicilan / total,
    pendidikan: limits.pendidikan / total,
    saving: limits.saving / total,
  };
};

export const distributeBudgetTotal = (
  nextTotal: number,
  weights: Record<CategoryGroupKey, number>,
): Record<CategoryGroupKey, number> => {
  if (nextTotal <= 0) {
    return {
      operasional: 0,
      cicilan: 0,
      pendidikan: 0,
      saving: 0,
    };
  }

  const unit = nextTotal >= 10_000 ? 1_000 : 1;
  const cicilan = Math.round((nextTotal * weights.cicilan) / unit) * unit;
  const pendidikan = Math.round((nextTotal * weights.pendidikan) / unit) * unit;
  let saving = Math.round((nextTotal * weights.saving) / unit) * unit;

  const nonOpSum = cicilan + pendidikan + saving;
  if (nonOpSum > nextTotal) {
    saving = Math.max(saving - (nonOpSum - nextTotal), 0);
  }
  const operasional = Math.max(nextTotal - cicilan - pendidikan - saving, 0);

  return {
    operasional,
    cicilan,
    pendidikan,
    saving,
  };
};

export const estimateTargetMonthLabel = (
  monthsAhead: number,
  baseDate: Date = getReferenceNow(),
): string => {
  const safeMonths = Math.max(monthsAhead, 1);
  return formatShortMonthYear(addMonths(baseDate, safeMonths));
};
