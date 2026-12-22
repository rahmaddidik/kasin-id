import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signOut } from "next-auth/react";
import { PATH } from "@/constants/paths";
import { clearAiReviewResult } from "@/lib/aiReviewStore";

export const useSignOutMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      clearAiReviewResult();
      queryClient.clear();
      await signOut({ callbackUrl: PATH.login, redirect: false });
      window.location.href = PATH.login;
    },
  });
};
