import type {
  InputSourceType,
  NotificationCategory,
  PeriodScope,
  TransactionType,
} from "@/types/domain";

export const INPUT_SOURCE_LABEL: Readonly<Record<InputSourceType, string>> = {
  voice_ai: "Voice AI",
  scan_ai: "Scan AI",
  manual: "Manual",
  autodebit: "Autodebit",
} as const;

export const INPUT_SOURCE_SELECT_OPTIONS: readonly {
  label: string;
  value: InputSourceType;
}[] = (["voice_ai", "scan_ai", "manual", "autodebit"] as const).map(
  (value) => ({
    label: INPUT_SOURCE_LABEL[value],
    value,
  }),
);

export const TRANSACTION_TYPE_LABEL: Readonly<Record<TransactionType, string>> =
  {
    expense: "Pengeluaran",
    income: "Pemasukan",
    transfer: "Transfer / Saving",
  } as const;

export const TRANSACTION_TYPE_SELECT_OPTIONS: readonly {
  label: string;
  value: TransactionType;
}[] = (["expense", "income", "transfer"] as const).map((value) => ({
  label: TRANSACTION_TYPE_LABEL[value],
  value,
}));

export const PERIOD_OPTIONS: readonly { key: PeriodScope; label: string }[] = [
  { key: "day", label: "Hari" },
  { key: "week", label: "Minggu" },
  { key: "month", label: "Bulan" },
  { key: "year", label: "Tahun" },
] as const;

export const NOTIFICATION_TAB_OPTIONS: readonly {
  key: NotificationCategory;
  label: string;
}[] = [
  { key: "all", label: "Semua" },
  { key: "bill", label: "Tagihan" },
  { key: "ai", label: "AI Insight" },
  { key: "system", label: "Sistem" },
] as const;

export const CUTOFF_DAY_OPTIONS: readonly { label: string; value: string }[] = [
  { label: "Tanggal 5 (Awal Bulan)", value: "5" },
  { label: "Tanggal 25 (Siklus Gajian)", value: "25" },
  { label: "Tanggal 28 (Akhir Bulan)", value: "28" },
] as const;

export const INCOME_SOURCE_OPTIONS: readonly string[] = [
  "Bonus & Proyek",
  "Gaji Bulanan",
  "Freelance",
  "Dividen / Bunga",
  "Refund / Cashback",
  "Lainnya",
] as const;
