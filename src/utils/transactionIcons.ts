import {
  ArrowLeftRight,
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  Coins,
  CreditCard,
  Fuel,
  GraduationCap,
  Landmark,
  Laptop,
  type LucideIcon,
  Percent,
  PiggyBank,
  Receipt,
  RotateCcw,
  School,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react";
import type { CategoryGroupKey } from "@/types/domain";

const GROUP_DEFAULT_ICON_MAP: Readonly<Record<CategoryGroupKey, LucideIcon>> = {
  operasional: Wallet,
  cicilan: Receipt,
  pendidikan: GraduationCap,
  saving: PiggyBank,
};

const SUB_CATEGORY_ICON_MAP: Readonly<Record<string, LucideIcon>> = {
  "makan & minuman": Utensils,
  "listrik & pam": Zap,
  bensin: Fuel,
  groceries: ShoppingCart,
  bank: Landmark,
  paylater: Smartphone,
  "credit card": CreditCard,
  kta: Banknote,
  "spp sekolah": School,
  "les anak": BookOpen,
  "dana darurat": ShieldCheck,
  investasi: TrendingUp,
  "target planner": Target,
  "gaji bulanan": Briefcase,
  "bonus & proyek": Award,
  freelance: Laptop,
  "dividen / bunga": Percent,
  "refund / cashback": RotateCcw,
  "saldo awal": Coins,
  "transfer aset": ArrowLeftRight,
};

const KEYWORD_ICON_RULES: readonly [readonly string[], LucideIcon][] = [
  [["makan"], Utensils],
  [["listrik", "pam"], Zap],
  [["bensin"], Fuel],
  [["grocer"], ShoppingCart],
  [["paylater"], Smartphone],
  [["credit card", "kartu kredit"], CreditCard],
  [["kta"], Banknote],
  [["bank"], Landmark],
  [["spp", "sekolah"], School],
  [["les"], BookOpen],
  [["darurat"], ShieldCheck],
  [["investasi"], TrendingUp],
  [["planner"], Target],
  [["transfer"], ArrowLeftRight],
  [["gaji"], Briefcase],
];

export const resolveTransactionIcon = (
  category: CategoryGroupKey,
  subCategory: string,
): LucideIcon => {
  const normalized = subCategory.trim().toLowerCase();
  if (!normalized || normalized === "other" || normalized === "lainnya") {
    return GROUP_DEFAULT_ICON_MAP[category];
  }
  const exact = SUB_CATEGORY_ICON_MAP[normalized];
  if (exact) {
    return exact;
  }
  const keywordMatch = KEYWORD_ICON_RULES.find(([keywords]) =>
    keywords.some((keyword) => normalized.includes(keyword)),
  );
  return keywordMatch ? keywordMatch[1] : GROUP_DEFAULT_ICON_MAP[category];
};
