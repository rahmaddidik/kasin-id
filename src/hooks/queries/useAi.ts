import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type {
  AiInsightsInput,
  AiParseReceiptInput,
  AiParseVoiceInput,
} from "@/schemas/ai.schema";
import { aiService } from "@/services/ai.service";
import { dashboardKeys, notificationKeys } from "./queryKeys";

export const useParseVoiceMutation = () =>
  useMutation({
    mutationFn: (payload: AiParseVoiceInput) => aiService.parseVoice(payload),
  });

export const useParseReceiptMutation = () =>
  useMutation({
    mutationFn: (payload: AiParseReceiptInput) =>
      aiService.parseReceipt(payload),
  });

export const useAiInsightsMutation = () => {
  const queryClient = useQueryClient();
  const { cacheScope, mode } = useAppWorkspace();
  return useMutation({
    mutationFn: (payload: AiInsightsInput) => aiService.getInsights(payload),
    onSuccess: () => {
      if (mode === "household") {
        queryClient.invalidateQueries({
          queryKey: notificationKeys.all(cacheScope),
        });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.all(cacheScope),
        });
      }
    },
  });
};
