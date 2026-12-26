import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MODAL_NAME } from "@/constants/overlays";
import { invalidateLedgerQueries } from "@/hooks/queries/queryInvalidation";
import { chatKeys } from "@/hooks/queries/queryKeys";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type {
  ChatAction,
  ChatActionCreatePayload,
  ChatActionUpdatePayload,
} from "@/schemas/chat.schema";
import {
  type ConfirmChatActionClientResult,
  chatService,
} from "@/services/chat.service";
import { workspaceIdentity } from "@/utils/workspaceIdentity";

const useChatScope = () => {
  const { userId, householdId, cacheScope, role } = useAppWorkspace();
  return {
    cacheScope,
    identity: workspaceIdentity(userId, householdId, role) ?? "",
  };
};

export const useConfirmChatAction = () => {
  const client = useQueryClient();
  const { cacheScope, identity } = useChatScope();

  return useMutation({
    mutationFn: async ({
      id,
      version,
    }: {
      id: string;
      version: number;
    }): Promise<ConfirmChatActionClientResult> => {
      try {
        return await chatService.confirmAction(id, version);
      } catch (error) {
        const hasStatus =
          typeof error === "object" && error !== null && "status" in error;
        if (!hasStatus) {
          const recovered = await chatService.getAction(id).catch(() => null);
          if (recovered?.status === "confirmed") {
            return {
              status: "confirmed",
              idempotent: true,
              action: recovered,
            };
          }
        }
        throw error;
      }
    },
    onSuccess: (result) => {
      if (identity) {
        void client.invalidateQueries({ queryKey: chatKeys.all(identity) });
      }
      if (result.status === "confirmed") {
        invalidateLedgerQueries(client, cacheScope);
      }
    },
    gcTime: 0,
  });
};

export const useReviseChatAction = () => {
  const client = useQueryClient();
  const { identity } = useChatScope();

  return useMutation({
    mutationFn: ({
      id,
      version,
      payload,
    }: {
      id: string;
      version: number;
      payload: ChatActionCreatePayload | ChatActionUpdatePayload;
    }) => chatService.reviseAction(id, version, payload),
    onSuccess: () => {
      if (identity) {
        void client.invalidateQueries({ queryKey: chatKeys.all(identity) });
      }
    },
    gcTime: 0,
  });
};

export const useCancelChatAction = () => {
  const client = useQueryClient();
  const { identity } = useChatScope();

  return useMutation({
    mutationFn: ({ id, version }: { id: string; version?: number }) =>
      chatService.cancelAction(id, version),
    onSuccess: () => {
      if (identity) {
        void client.invalidateQueries({ queryKey: chatKeys.all(identity) });
      }
    },
    gcTime: 0,
  });
};

export const useChatDraftActionHandlers = () => {
  const overlay = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const confirmAction = useConfirmChatAction();
  const cancelAction = useCancelChatAction();

  const showError = (error: unknown, fallback: string) => {
    showSnackbar(
      error instanceof Error && error.message ? error.message : fallback,
      "error",
    );
  };

  const runConfirmAction = (action: ChatAction, closeOverlay = false) => {
    confirmAction.mutate(
      { id: action.id, version: action.version },
      {
        onSuccess: (res) => {
          if (closeOverlay) overlay.close();
          if (res.status === "confirmed") {
            const okLabel =
              action.actionType === "transaction.delete"
                ? "Transaksi dihapus"
                : action.actionType === "transaction.update"
                  ? "Perubahan transaksi disimpan"
                  : "Transaksi tersimpan";
            showSnackbar(okLabel, "success");
          } else {
            showSnackbar(res.message, "warning");
          }
        },
        onError: (error) => showError(error, "Belum bisa menyimpan draf."),
      },
    );
  };

  const handleConfirmAction = (action: ChatAction) => {
    if (action.preview.destructive) {
      overlay.open({ modal: MODAL_NAME.confirmChatAction, id: action.id });
      return;
    }
    runConfirmAction(action);
  };

  const handleEditAction = (action: ChatAction) => {
    overlay.open({ modal: MODAL_NAME.editChatAction, id: action.id });
  };

  const handleCancelAction = (action: ChatAction) => {
    cancelAction.mutate(
      { id: action.id, version: action.version },
      {
        onError: (error) => showError(error, "Gagal membatalkan draf."),
      },
    );
  };

  const busyActionId = confirmAction.isPending
    ? (confirmAction.variables?.id ?? null)
    : cancelAction.isPending
      ? (cancelAction.variables?.id ?? null)
      : null;

  return {
    busyActionId,
    confirmingAction: confirmAction.isPending,
    runConfirmAction,
    handleConfirmAction,
    handleEditAction,
    handleCancelAction,
  };
};
