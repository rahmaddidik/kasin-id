import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { PATH } from "@/constants/paths";
import { WORKSPACE_TRANSITION_KEY } from "@/constants/workspace";
import { clearAiReviewResult } from "@/lib/aiReviewStore";
import { clearPersistedQueryCache } from "@/lib/queryCacheStorage";

export function useHouseholdSelection(activeHouseholdId?: string) {
  const { update, status } = useSession();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: WORKSPACE_TRANSITION_KEY,
    mutationFn: async (selection: string) => {
      await queryClient.cancelQueries();
      const session = await update({ householdSelection: selection });
      if (
        !session?.activeHouseholdId ||
        (selection === "own"
          ? session.activeHouseholdId === activeHouseholdId
          : session.activeHouseholdId !== selection)
      ) {
        throw new Error("Buku kas belum bisa diganti. Silakan coba lagi.");
      }
      queryClient.getQueryCache().clear();
      await clearPersistedQueryCache();
      clearAiReviewResult();
      window.location.replace(PATH.home);
      return new Promise<never>(() => undefined);
    },
  });
  return { mutation, ready: status === "authenticated" };
}
