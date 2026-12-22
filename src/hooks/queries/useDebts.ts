import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type { DebtFormData, PayDebtFormData } from "@/schemas/asset.schema";
import { debtService } from "@/services/debt.service";
import { invalidateLedgerQueries } from "./queryInvalidation";
import { debtKeys } from "./queryKeys";

export { debtKeys };

export const useDebtOverviewQuery = () => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: debtKeys.all(cacheScope),
    queryFn: () => debtService.getOverview(mode),
    enabled: cacheScope !== "unscoped",
  });
};

export const useCreateDebtMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: DebtFormData) =>
      debtService.createDebt(payload, mode),
    onSuccess: () =>
      invalidateLedgerQueries(queryClient, cacheScope, [
        "debts",
        "dashboard",
        "budgetMonthly",
        "budgetPlanners",
        "notifications",
        "analytics",
      ]),
  });
};

export const useUpdateDebtMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: DebtFormData }) =>
      debtService.updateDebt(id, payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const useDeleteDebtMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (id: string) => debtService.deleteDebt(id, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const usePayDebtMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({
      debtId,
      payload,
    }: {
      debtId: string;
      payload: PayDebtFormData;
    }) => debtService.payDebt(debtId, payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};
