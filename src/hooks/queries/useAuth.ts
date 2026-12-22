import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signIn, signOut } from "next-auth/react";
import { PATH } from "@/constants/paths";
import { WORKSPACE_TRANSITION_KEY } from "@/constants/workspace";
import { clearAiReviewResult } from "@/lib/aiReviewStore";
import { clearPersistedQueryCache } from "@/lib/queryCacheStorage";

export const useSignOutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: WORKSPACE_TRANSITION_KEY,
    mutationFn: async (action?: "switch") => {
      const result = await signOut({
        callbackUrl: PATH.login,
        redirect: false,
      });
      if (new URL(result.url, window.location.origin).pathname !== PATH.login) {
        throw new Error("Sign out failed");
      }
      clearAiReviewResult();
      await queryClient.cancelQueries();
      queryClient.getQueryCache().clear();
      await clearPersistedQueryCache();
      if (action === "switch") {
        try {
          await signIn("google", { callbackUrl: PATH.onboarding });
        } catch {
          window.location.replace(PATH.login);
        }
      } else {
        window.location.replace(PATH.login);
      }
      return new Promise<never>(() => undefined);
    },
  });
};
