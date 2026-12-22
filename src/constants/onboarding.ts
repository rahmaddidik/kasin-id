export const ONBOARDING_STEPS = [
  "introduction",
  "income",
  "budget",
  "primary_asset",
  "first_expense",
  "invite",
] as const;

export const ONBOARDING_BUDGET_KEYS = [
  "operasional",
  "cicilan",
  "pendidikan",
  "saving",
] as const;

export const ONBOARDING_BUDGET_PERCENT = {
  operasional: 60,
  cicilan: 15,
  pendidikan: 10,
  saving: 15,
} as const;
