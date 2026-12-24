import type {
  NotificationListParams,
  PeriodScope,
  TransactionListParams,
} from "@/types/domain";

export const ledgerScopeKey = (scope: string) => ["ledger", scope] as const;

export const chatKeys = {
  all: (identity: string) => ["chat", identity] as const,
  history: (identity: string) =>
    [...chatKeys.all(identity), "history"] as const,
  quota: (identity: string) => [...chatKeys.all(identity), "quota"] as const,
  room: (identity: string, id: string) =>
    [...chatKeys.all(identity), "room", id] as const,
};

export const transactionKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "transactions"] as const,
  list: (scope: string, params: TransactionListParams) =>
    [...transactionKeys.all(scope), "list", params] as const,
  detail: (scope: string, id: string) =>
    [...transactionKeys.all(scope), "detail", id] as const,
  accounts: (scope: string) => [...ledgerScopeKey(scope), "accounts"] as const,
};

export const dashboardKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "dashboard"] as const,
  insight: (scope: string, period: PeriodScope) =>
    [...dashboardKeys.all(scope), "insight", period] as const,
  summary: (scope: string, period: PeriodScope) =>
    [...dashboardKeys.all(scope), "summary", period] as const,
};

export const budgetKeys = {
  monthly: (scope: string) =>
    [...ledgerScopeKey(scope), "budgets", "monthly"] as const,
  planners: (scope: string) =>
    [...ledgerScopeKey(scope), "budgets", "planners"] as const,
};

export const assetKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "assets"] as const,
};

export const debtKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "debts"] as const,
};

export const notificationKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "notifications"] as const,
  list: (scope: string, params: NotificationListParams) =>
    [...notificationKeys.all(scope), "list", params] as const,
  settings: (scope: string) =>
    [...notificationKeys.all(scope), "settings"] as const,
};

export const analyticsKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "analytics"] as const,
  report: (scope: string, period: PeriodScope, offset: number) =>
    [...analyticsKeys.all(scope), period, offset] as const,
};

export const settingsKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "settings"] as const,
};

export const invitationKeys = {
  all: (scope: string) => [...ledgerScopeKey(scope), "invitations"] as const,
};
