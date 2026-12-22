import type { AccountBadgeColor, AssetKind } from "@/types/domain";

export const ASSET_KIND_OPTIONS: readonly { key: AssetKind; label: string }[] =
  [
    { key: "bank", label: "Bank" },
    { key: "ewallet", label: "E-Wallet" },
    { key: "investment", label: "Investasi" },
    { key: "cash", label: "Tunai" },
    { key: "other", label: "Lainnya" },
  ] as const;

export const ACCOUNT_BADGE_COLOR_OPTIONS: readonly {
  key: AccountBadgeColor;
  label: string;
}[] = [
  { key: "blue", label: "Biru" },
  { key: "amber", label: "Kuning" },
  { key: "green", label: "Hijau" },
  { key: "pink", label: "Pink" },
  { key: "purple", label: "Ungu" },
  { key: "rose", label: "Merah" },
  { key: "neutral", label: "Abu-abu" },
] as const;

export const DEFAULT_BADGE_COLOR_BY_KIND: Readonly<
  Record<AssetKind, AccountBadgeColor>
> = {
  bank: "blue",
  investment: "green",
  ewallet: "amber",
  cash: "pink",
  other: "neutral",
};

export const TRANSFER_PRESET_AMOUNTS: readonly {
  label: string;
  amount: number;
}[] = [
  { label: "Rp 500rb", amount: 500_000 },
  { label: "Rp 1jt", amount: 1_000_000 },
  { label: "Rp 2jt", amount: 2_000_000 },
  { label: "Rp 5jt", amount: 5_000_000 },
] as const;
