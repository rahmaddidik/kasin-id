import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type {
  AccountFormData,
  TransferAssetFormData,
} from "@/schemas/asset.schema";
import { assetService } from "@/services/asset.service";
import type { AppWorkspace } from "@/types/workspace";
import { invalidateLedgerQueries } from "./queryInvalidation";
import { assetKeys } from "./queryKeys";

export { assetKeys };

export const assetOverviewOptions = ({ mode, cacheScope }: AppWorkspace) =>
  queryOptions({
    queryKey: assetKeys.all(cacheScope),
    queryFn: ({ signal }) => assetService.getOverview(mode, signal),
    enabled: cacheScope !== "unscoped",
  });

export const useAssetOverviewQuery = () => {
  const workspace = useAppWorkspace();
  return useQuery(assetOverviewOptions(workspace));
};

export const useCreateAccountMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: AccountFormData) =>
      assetService.createAccount(payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const useUpdateAccountMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AccountFormData }) =>
      assetService.updateAccount(id, payload, mode),
    onSuccess: () =>
      invalidateLedgerQueries(queryClient, cacheScope, [
        "assets",
        "accounts",
        "transactions",
        "dashboard",
        "analytics",
      ]),
  });
};

export const useDeleteAccountMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (id: string) => assetService.deleteAccount(id, mode),
    onSuccess: () =>
      invalidateLedgerQueries(queryClient, cacheScope, [
        "assets",
        "accounts",
        "transactions",
        "dashboard",
        "analytics",
      ]),
  });
};

export const useTransferAssetMutation = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: TransferAssetFormData) =>
      assetService.transfer(payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};
