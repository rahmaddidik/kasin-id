import type { PlannerIconKey } from "@/types/domain";

export const PLANNER_TARGET_PRESETS: readonly {
  label: string;
  amount: number;
}[] = [
  { label: "Rp 5jt", amount: 5_000_000 },
  { label: "Rp 10jt", amount: 10_000_000 },
  { label: "Rp 15jt", amount: 15_000_000 },
  { label: "Rp 25jt", amount: 25_000_000 },
] as const;

export const PLANNER_DEPOSIT_PRESETS: readonly {
  label: string;
  amount: number;
}[] = [
  { label: "Rp 250rb", amount: 250_000 },
  { label: "Rp 500rb", amount: 500_000 },
  { label: "Rp 1.000.000", amount: 1_000_000 },
] as const;

export const PLANNER_ICON_OPTIONS: readonly {
  key: PlannerIconKey;
  label: string;
}[] = [
  { key: "education", label: "Pendidikan" },
  { key: "plane", label: "Liburan" },
  { key: "tent", label: "Camping" },
  { key: "car", label: "Mudik" },
  { key: "sparkles", label: "Impian" },
] as const;
