import type { CategoryGroupKey, DebtCategory } from "@/types/domain";

const CURRENT_DEBT_CATEGORY_LABELS = {
  bank: "Bank",
  paylater: "Paylater",
  credit_card: "Credit Card",
  kta: "KTA",
  other: "Lainnya",
} as const;

export const DEBT_CATEGORY_OPTIONS = (
  Object.keys(CURRENT_DEBT_CATEGORY_LABELS) as Array<
    keyof typeof CURRENT_DEBT_CATEGORY_LABELS
  >
).map((key) => ({ key, label: CURRENT_DEBT_CATEGORY_LABELS[key] }));

export const DEBT_CATEGORY_LABELS: Record<DebtCategory, string> = {
  ...CURRENT_DEBT_CATEGORY_LABELS,
  kpr: CURRENT_DEBT_CATEGORY_LABELS.bank,
  vehicle: CURRENT_DEBT_CATEGORY_LABELS.other,
};

export const CATEGORY_GROUPS: Readonly<
  Record<
    CategoryGroupKey,
    { label: string; code: string; subCategories: readonly string[] }
  >
> = {
  operasional: {
    label: "Operasional",
    code: "OP",
    subCategories: [
      "Makan & Minuman",
      "Listrik & PAM",
      "Bensin",
      "Groceries",
      "Lainnya",
    ],
  },
  cicilan: {
    label: "Cicilan",
    code: "CC",
    subCategories: DEBT_CATEGORY_OPTIONS.map((option) => option.label),
  },
  pendidikan: {
    label: "Pendidikan",
    code: "PD",
    subCategories: ["SPP Sekolah", "Les Anak", "Lainnya"],
  },
  saving: {
    label: "Saving",
    code: "SV",
    subCategories: ["Dana Darurat", "Investasi", "Target Planner", "Lainnya"],
  },
} as const;

export const CATEGORY_GROUP_KEYS: readonly CategoryGroupKey[] = [
  "operasional",
  "cicilan",
  "pendidikan",
  "saving",
] as const;

export const CATEGORY_SELECT_OPTIONS: readonly {
  label: string;
  value: CategoryGroupKey;
}[] = CATEGORY_GROUP_KEYS.map((key) => ({
  label: CATEGORY_GROUPS[key].label,
  value: key,
}));
