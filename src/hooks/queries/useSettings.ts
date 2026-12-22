import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { settingsService } from "@/services/settings.service";
import type { HouseholdSettings } from "@/types/domain";
import { invalidateLedgerQueries } from "./queryInvalidation";
import { settingsKeys } from "./queryKeys";

export { settingsKeys };

export const useHouseholdSettingsQuery = (enabled = true) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: settingsKeys.all(cacheScope),
    queryFn: () => settingsService.get(mode),
    enabled: enabled && cacheScope !== "unscoped",
  });
};

export const useUpdateHouseholdSettings = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: Partial<HouseholdSettings>) =>
      settingsService.update(payload, mode),
    onMutate: async (payload) => {
      const key = settingsKeys.all(cacheScope);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<HouseholdSettings>(key);
      if (previous) {
        queryClient.setQueryData<HouseholdSettings>(key, {
          ...previous,
          ...payload,
        });
      }
      return { previous };
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          settingsKeys.all(cacheScope),
          context.previous,
        );
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(settingsKeys.all(cacheScope), updated);
    },
    onSettled: () => {
      invalidateLedgerQueries(queryClient, cacheScope);
    },
  });
};
