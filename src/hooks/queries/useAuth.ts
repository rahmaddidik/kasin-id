import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signIn, signOut } from "next-auth/react";
import { PATH } from "@/constants/paths";
import { clearAiReviewResult } from "@/lib/aiReviewStore";

export const useSignOutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (action?: "switch") => {
      const result = await signOut({
        callbackUrl: PATH.login,
        redirect: false,
      });
      if (new URL(result.url, window.location.origin).pathname !== PATH.login) {
        throw new Error("Sign out failed");
      }
      clearAiReviewResult();
      queryClient.clear();
      if (action === "switch") {
        try {
          await signIn("google", { callbackUrl: PATH.onboarding });
          return;
        } catch {
          window.location.replace(PATH.login);
          return;
        }
      }
      window.location.replace(PATH.login);
    },
  });
};
