import type { QueryClient } from "@tanstack/react-query";
import {
  analyticsKeys,
  assetKeys,
  budgetKeys,
  dashboardKeys,
  debtKeys,
  notificationKeys,
  transactionKeys,
} from "./queryKeys";

export type LedgerQueryScope =
  | "transactions"
  | "accounts"
  | "dashboard"
  | "budgetMonthly"
  | "budgetPlanners"
  | "assets"
  | "debts"
  | "notifications"
  | "analytics";

const SCOPE_KEY_MAP: Record<
  LedgerQueryScope,
  (scope: string) => readonly unknown[]
> = {
  transactions: transactionKeys.all,
  accounts: transactionKeys.accounts,
  dashboard: dashboardKeys.all,
  budgetMonthly: budgetKeys.monthly,
  budgetPlanners: budgetKeys.planners,
  assets: assetKeys.all,
  debts: debtKeys.all,
  notifications: notificationKeys.all,
  analytics: analyticsKeys.all,
};

const ALL_LEDGER_SCOPES = Object.keys(
  SCOPE_KEY_MAP,
) as readonly LedgerQueryScope[];

export const invalidateLedgerQueries = (
  queryClient: QueryClient,
  scope: string,
  scopes: readonly LedgerQueryScope[] = ALL_LEDGER_SCOPES,
): void => {
  for (const key of scopes) {
    const queryKey = SCOPE_KEY_MAP[key](scope);
    void queryClient.cancelQueries({ queryKey });
    void queryClient.invalidateQueries({ queryKey });
  }
};
