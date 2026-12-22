import {
  ONBOARDING_BUDGET_KEYS,
  ONBOARDING_BUDGET_PERCENT,
} from "@/constants/onboarding";
import type { OnboardingBudget } from "@/schemas/onboarding.schema";

export function onboardingBudgetTotal(budget: Partial<OnboardingBudget>) {
  return ONBOARDING_BUDGET_KEYS.reduce(
    (total, key) => total + (budget[key] ?? 0),
    0,
  );
}

export function onboardingAmountFromPercent(
  income: number,
  text: string,
): number | null {
  if (!/^\d{0,10}(?:[.,]\d?)?$/.test(text)) return null;
  const [whole = "", decimal = ""] = text.split(/[.,]/);
  const tenths = Number(whole) * 10 + Number(decimal);
  return Math.round((income * tenths) / 1_000);
}

export function recommendOnboardingBudget(income: number): OnboardingBudget {
  const cicilan = Math.floor(
    (income * ONBOARDING_BUDGET_PERCENT.cicilan) / 100,
  );
  const pendidikan = Math.floor(
    (income * ONBOARDING_BUDGET_PERCENT.pendidikan) / 100,
  );
  const saving = Math.floor((income * ONBOARDING_BUDGET_PERCENT.saving) / 100);
  return {
    operasional: income - cicilan - pendidikan - saving,
    cicilan,
    pendidikan,
    saving,
  };
}

export function onboardingDate(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
