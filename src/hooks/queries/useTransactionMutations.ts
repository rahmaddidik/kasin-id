import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type { TransactionEditFormData } from "@/schemas/transaction.schema";
import {
  type ManualTransactionPayload,
  transactionService,
} from "@/services/transaction.service";
import type { AiDraftTransaction } from "@/types/domain";
import { invalidateLedgerQueries } from "./queryInvalidation";
import { transactionKeys } from "./queryKeys";

export const useCreateManualTransaction = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: ManualTransactionPayload) =>
      transactionService.createManual(payload, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const useBatchCreateAiTransactions = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (drafts: readonly AiDraftTransaction[]) =>
      transactionService.createBatchFromAi(drafts, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: TransactionEditFormData;
    }) => transactionService.update(id, values, mode),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        transactionKeys.detail(cacheScope, updated.id),
        updated,
      );
      invalidateLedgerQueries(queryClient, cacheScope);
    },
  });
};

export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (id: string) => transactionService.remove(id, mode),
    onSuccess: () => invalidateLedgerQueries(queryClient, cacheScope),
  });
};
