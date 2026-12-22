import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { saveOnboardingAction } from "@/app/(auth)/onboarding/actions";
import type { OnboardingRequest } from "@/schemas/onboarding.schema";
import type { OnboardingProgress } from "@/types/onboarding";

export function useOnboarding(
  householdId: string,
  initialProgress: OnboardingProgress,
) {
  const queryClient = useQueryClient();
  const queryKey = ["onboarding", householdId];
  const { data } = useQuery({
    queryKey,
    queryFn: skipToken,
    initialData: initialProgress,
  });
  const progress =
    data && data.revision >= initialProgress.revision ? data : initialProgress;

  const mutation = useMutation({
    mutationFn: (request: OnboardingRequest) => saveOnboardingAction(request),
    onSuccess: (result) => {
      if (result.status === "saved" || result.status === "conflict") {
        queryClient.setQueryData<OnboardingProgress>(queryKey, result.progress);
      }
    },
  });
  return { progress, mutation };
}
