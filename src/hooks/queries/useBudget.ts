import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type {
  BudgetConfigureFormData,
  PlannerDepositFormData,
  PlannerFormData,
  PlannerUseFormData,
} from "@/schemas/budget.schema";
import { budgetService } from "@/services/budget.service";
import type { AppWorkspace } from "@/types/workspace";
import { invalidateLedgerQueries } from "./queryInvalidation";
import { budgetKeys } from "./queryKeys";

export { budgetKeys };

export const monthlyBudgetOptions = ({ mode, cacheScope }: AppWorkspace) =>
  queryOptions({
    queryKey: budgetKeys.monthly(cacheScope),
    queryFn: ({ signal }) => budgetService.getMonthlyBudget(mode, signal),
    enabled: cacheScope !== "unscoped",
  });

export const useMonthlyBudgetQuery = () => {
  const workspace = useAppWorkspace();
  return useQuery(monthlyBudgetOptions(workspace));
};

export const usePlannerOverviewQuery = () => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: budgetKeys.planners(cacheScope),
    queryFn: () => budgetService.getPlannerOverview(mode),
    enabled: cacheScope !== "unscoped",
  });
};

export const useConfigureBudgetMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: BudgetConfigureFormData) =>
      budgetService.configureBudget(payload, mode),
    onSuccess: () =>
      invalidateLedgerQueries(queryClient, cacheScope, [
        "budgetMonthly",
        "budgetPlanners",
        "notifications",
        "dashboard",
        "analytics",
      ]),
  });
};

export const useCreatePlannerMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: PlannerFormData) =>
      budgetService.createPlanner(payload, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.planners(cacheScope),
      });
    },
  });
};

export const useUpdatePlannerMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({
      plannerId,
      payload,
    }: {
      plannerId: string;
      payload: PlannerFormData;
    }) => budgetService.updatePlanner(plannerId, payload, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.planners(cacheScope),
      });
    },
  });
};

export const useDeletePlannerMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (plannerId: string) =>
      budgetService.deletePlanner(plannerId, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: budgetKeys.planners(cacheScope),
      });
    },
  });
};

export const useDepositPlannerMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({
      plannerId,
      payload,
    }: {
      plannerId: string;
      payload: PlannerDepositFormData;
    }) => budgetService.depositPlanner(plannerId, payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const useUsePlannerMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({
      plannerId,
      payload,
    }: {
      plannerId: string;
      payload: PlannerUseFormData;
    }) => budgetService.spendPlanner(plannerId, payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};
