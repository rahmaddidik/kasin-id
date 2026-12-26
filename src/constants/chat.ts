import { PATH } from "./paths";

export const CHAT_LIMITS = {
  maxMessageLength: 2000,
  maxAssistantLength: 12000,
  rateLimitPerMinute: 6,
  dailyUserQuota: 30,
  dailyHouseholdQuota: 100,
  maxContextMessages: 12,
  maxContextTokensApprox: 8000,
  maxModelCalls: 3,
  maxToolCalls: 4,
  maxOutputTokens: 1200,
  activeRunStaleSeconds: 90,
  searchPageSize: 10,
  draftExpiryMinutes: 10,
} as const;

export const CHAT_EXPERTISE_VERSION = "2026-12-24.v1";

export const CHAT_ALLOWED_ROUTES = {
  home: PATH.home,
  transactions: PATH.transactions,
  budget: PATH.budget,
  planner: `${PATH.budget}?tab=planner`,
  assets: PATH.assets,
  debts: `${PATH.assets}?tab=debts`,
  analytics: PATH.analytics,
  account: PATH.account,
  invitations: PATH.accountInvitations,
  categories: PATH.accountCategories,
  notifications: PATH.notifications,
} as const;

export const CHAT_STARTER_PROMPTS = [
  "Berapa sisa budget bulan ini?",
  "Rencanakan dana darurat 6 bulan",
  "Analisis pengeluaran bulan ini",
  "Bandingkan pemasukan dan pengeluaran",
] as const;
