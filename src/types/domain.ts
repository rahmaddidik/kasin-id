import type { TransactionItem } from "@/schemas/ai.schema";
import type { HouseholdMembership } from "@/types/workspace";

export type { TransactionItem };

export type CategoryGroupKey =
  | "operasional"
  | "cicilan"
  | "pendidikan"
  | "saving";

export type TransactionType = "expense" | "income" | "transfer";

export type InputSourceType = "voice_ai" | "scan_ai" | "manual" | "autodebit";

export type AssetKind = "bank" | "investment" | "ewallet" | "cash" | "other";

export type AccountBadgeColor =
  | "blue"
  | "amber"
  | "green"
  | "pink"
  | "purple"
  | "rose"
  | "neutral";

export type DebtCategory =
  | "bank"
  | "paylater"
  | "credit_card"
  | "kta"
  | "other"
  | "kpr"
  | "vehicle";

export type PlannerIconKey =
  | "plane"
  | "tent"
  | "car"
  | "education"
  | "sparkles";

export type PeriodScope = "day" | "week" | "month" | "year";

export type NotificationCategory = "all" | "bill" | "ai" | "system";

export interface UserData {
  id: number;
  fullname: string;
  username: string;
  email: string;
  householdName: string;
  token?: string;
}

export interface Account {
  id: string;
  name: string;
  shortCode: string;
  subtitle: string;
  kind: AssetKind;
  badgeColor?: AccountBadgeColor;
  balance: number;
  includeInNetWorth: boolean;
}

export interface AssetOverviewResponse {
  totalNetWorth: number;
  includedCount: number;
  bankTotal: number;
  investmentTotal: number;
  ewalletTotal: number;
  cashTotal: number;
  otherTotal: number;
  accounts: Account[];
}

export interface DebtPaymentCycle {
  value: "current_month" | "next_cycle";
  label: string;
  periodStart: string;
  dueDate?: string;
  paid: boolean;
  dueLabel: string;
}

export interface DebtItem {
  id: string;
  name: string;
  category: DebtCategory;
  monthlyInstallment: number;
  paidTenor: number;
  totalTenor: number;
  remainingPrincipal: number;
  dueDay: number;
  dueDate?: string;
  dueLabel: string;
  defaultAccountId: string;
  autoSyncBudget: boolean;
  paymentCycles?: DebtPaymentCycle[];
  hasPayments?: boolean;
  currentPeriodPaid?: boolean;
  currentPeriodPaidByPayment?: boolean;
  firstDueMonth?: string;
  currentPeriodBeforeStart?: boolean;
}

export interface DebtOverviewResponse {
  totalRemainingDebt: number;
  totalMonthlyInstallment: number;
  monthlyIncome: number;
  dtiRatioPercent: number;
  upcomingDue: DebtItem | null;
  debts: DebtItem[];
}

export interface SubCategoryBudgetItem {
  name: string;
  spent: number;
  limit: number;
  statusLabel?: string;
}

export interface CategoryBudgetDetail {
  key: CategoryGroupKey;
  label: string;
  code: string;
  spent: number;
  limit: number;
  percentage: number;
  subCategories: SubCategoryBudgetItem[];
  automaticLimit?: number;
}

export interface BudgetMonthlyResponse {
  periodLabel: string;
  totalRealized: number;
  totalLimit: number;
  realizedPercent: number;
  monthlyIncome: number;
  unallocatedIncome: number;
  remainingDays: number;
  safeDailyLimit: number;
  categories: CategoryBudgetDetail[];
}

export interface PlannerAccountAllocation {
  accountId: string;
  accountName: string;
  amount: number;
}

export interface PlannerItem {
  id: string;
  name: string;
  description: string;
  iconKey: PlannerIconKey;
  currentAmount: number;
  targetAmount: number;
  targetMonthLabel: string;
  monthsRemaining: number;
  note?: string;
  accountAllocations?: PlannerAccountAllocation[];
}

export interface PlannerOverviewResponse {
  totalCollected: number;
  totalTarget: number;
  overallPercent: number;
  savingRealized: number;
  savingLimit: number;
  savingAvailableQuota: number;
  planners: PlannerItem[];
}

export interface Transaction {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  type: TransactionType;
  categoryGroup: CategoryGroupKey;
  subCategory: string;
  accountId: string;
  accountName: string;
  targetAccountId?: string;
  targetAccountName?: string;
  source: InputSourceType;
  createdByName?: string;
  occurredAt: string;
  displayDate: string;
  displayTime: string;
  note?: string;
  receiptFilename?: string;
  ocrConfidence?: number;
  items?: TransactionItem[];
  isIncludedOpeningExpense?: boolean;
  debtId?: string;
  plannerId?: string;
}

export interface TransactionListParams {
  search?: string;
  categoryGroup?: CategoryGroupKey | "all";
  type?: TransactionType | "all";
  accountId?: string | "all";
  source?: InputSourceType | "all";
}

export interface TransactionGroup {
  key: string;
  label: string;
  count: number;
  netAmount: number;
  transactions: Transaction[];
}

export interface TransactionListResponse {
  periodLabel: string;
  totalCount: number;
  totalIncome: number;
  totalExpense: number;
  groups: TransactionGroup[];
  items: Transaction[];
}

export interface CategorySummaryItem {
  key: CategoryGroupKey;
  label: string;
  spent: number;
  limit: number;
  percentage: number;
}

export interface DashboardSummaryResponse {
  period: PeriodScope;
  periodLabel: string;
  netCashflow: number;
  surplusPercent: number;
  totalIncome: number;
  totalExpense: number;
  totalAssets: number;
  privacyMasked?: boolean;
  categories: CategorySummaryItem[];
  recentTransactions: Transaction[];
  unreadNotificationCount: number;
}

export interface NotificationItem {
  id: string;
  category: Exclude<NotificationCategory, "all">;
  badgeCode: string;
  title: string;
  description: string;
  timestampLabel: string;
  createdAt: string;
  dayKey: string;
  unread: boolean;
  targetHref: string;
}

export interface NotificationDueReminder {
  id: string;
  debtId: string;
  title: string;
  amount: number;
  dueLabel: string;
  daysUntilDue?: number;
  accountSubtitle: string;
}

export interface NotificationSettings {
  dueReminderH3: boolean;
  weeklyAiSummary: boolean;
  familyActivity: boolean;
  budgetAlerts: boolean;
}

export type NotificationReadStatus = "all" | "unread" | "read";

export interface NotificationListParams {
  view?: "recent" | "history";
  category?: NotificationCategory;
  readStatus?: NotificationReadStatus;
  search?: string;
  from?: string;
  to?: string;
  cursor?: string;
}

export type NotificationBudgetAlert = Pick<
  NotificationItem,
  "id" | "title" | "description" | "targetHref"
>;

export interface NotificationListResponse {
  unreadCount: number;
  dueReminder: NotificationDueReminder | null;
  dueReminders: NotificationDueReminder[];
  budgetAlerts: NotificationBudgetAlert[];
  nextCursor: string | null;
  aiHighlight: {
    title: string;
    description: string;
  } | null;
  items: NotificationItem[];
  settings: NotificationSettings;
}

export interface HouseholdSettings {
  householdName: string;
  cutoffDay: number;
  privacyMasked: boolean;
  memberCount?: number;
  estimatedMonthlyIncome?: number | null;
  currencyCode?: string;
  timezone?: string;
  memberships?: HouseholdMembership[];
}

export interface AiDraftTransaction {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  type: TransactionType;
  categoryGroup: CategoryGroupKey;
  subCategory: string;
  accountId: string;
  targetAccountId?: string;
  source: Extract<InputSourceType, "voice_ai" | "scan_ai">;
  confidence: number;
  occurredAt: string;
  displayDate: string;
  displayTime: string;
  note?: string;
  receiptFilename?: string;
  items?: TransactionItem[];
}

export interface AiParseResult {
  engine: "gemini" | "smart-local";
  summary: string;
  transcript?: string;
  drafts: AiDraftTransaction[];
}

export type AnalyticsChartMode = "cashflow" | "income_expense";

export interface AnalyticsPoint {
  label: string;
  dateRange?: string;
  baselineDateRange?: string;
  current: number | null;
  baseline: number | null;
  income: number;
  expense: number;
  forecast?: boolean;
  isCurrentCheckpoint?: boolean;
}

export interface AnalyticsComparisonRow {
  key: string;
  label: string;
  shareLabel?: string;
  amountLabel: string;
  deltaLabel: string;
  colorKey: CategoryGroupKey | "neutral";
  isPositive: boolean;
}

export interface AnalyticsReportResponse {
  period: PeriodScope;
  periodTitle: string;
  cashflowSummary?: {
    incomeCount: number;
    expenseCount: number;
    elapsedDays: number;
  };
  transactionWindow?: {
    startsAt: string;
    endsAt: string;
    asOf: string;
  };
  comparisonSubtitle: string;
  canGoPrev: boolean;
  canGoNext: boolean;
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  incomeDeltaLabel: string;
  expenseDeltaLabel: string;
  expenseDeltaPositive: boolean;
  cashflowDeltaLabel: string;
  chartTitle: string;
  chartDeltaPill: string;
  chartDeltaPositive: boolean;
  currentLegendLabel: string;
  baselineLegendLabel: string;
  points: AnalyticsPoint[];
  barPoints: AnalyticsPoint[];
  comparisonSectionTitle: string;
  categoryComparisons: AnalyticsComparisonRow[];
  healthTitle: string;
  healthBadgeLabel: string;
  healthBadgePositive: boolean;
  healthDescription: string;
  txCount: number;
}

export interface HouseholdInvitation {
  id: string;
  email: string;
  deliveryStatus: "pending" | "sent" | "failed";
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  inviteUrl?: string | null;
}
