import type { NotificationSettings } from "@/types/domain";

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  dueReminderH3: true,
  weeklyAiSummary: true,
  familyActivity: true,
  budgetAlerts: true,
};

export const RECENT_NOTIFICATION_LIMIT = 10;
export const NOTIFICATION_HISTORY_PAGE_SIZE = 20;
export const RECENT_NOTIFICATION_DAYS = 30;

export const NOTIFICATION_READ_OPTIONS = [
  { value: "all", label: "Semua" },
  { value: "unread", label: "Belum dibaca" },
  { value: "read", label: "Dibaca" },
] as const;

export const NOTIFICATION_RANGE_OPTIONS = [
  { value: "seven", label: "7 hari terakhir" },
  { value: "thirty", label: "30 hari terakhir" },
  { value: "custom", label: "Pilih rentang tanggal" },
  { value: "all", label: "Semua waktu" },
] as const;
