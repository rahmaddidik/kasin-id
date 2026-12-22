import { useQuery } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { transactionService } from "@/services/transaction.service";
import type { TransactionListParams } from "@/types/domain";
import { transactionKeys } from "./queryKeys";

export { transactionKeys };

export const useTransactionsQuery = (
  params: TransactionListParams,
  options?: { enabled?: boolean },
) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: transactionKeys.list(cacheScope, params),
    queryFn: () => transactionService.list(params, mode),
    placeholderData: (previous) => previous,
    enabled: (options?.enabled ?? true) && cacheScope !== "unscoped",
  });
};

export const useTransactionQuery = (id: string) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: transactionKeys.detail(cacheScope, id),
    queryFn: () => transactionService.detail(id, mode),
    enabled: Boolean(id) && cacheScope !== "unscoped",
  });
};

export const useAccountsQuery = (options?: { enabled?: boolean }) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: transactionKeys.accounts(cacheScope),
    queryFn: () => transactionService.listAccounts(mode),
    enabled: (options?.enabled ?? true) && cacheScope !== "unscoped",
  });
};
