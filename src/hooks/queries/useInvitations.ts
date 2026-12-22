import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { invitationService } from "@/services/invitation.service";
import { invitationKeys } from "./queryKeys";

export const useInvitationsQuery = () => {
  const { mode, role, cacheScope } = useAppWorkspace();
  return useQuery({
    queryKey: invitationKeys.all(cacheScope),
    queryFn: invitationService.list,
    enabled: mode === "household" && role === "owner",
  });
};

export const useQueueInvitation = () => {
  const { cacheScope } = useAppWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invitationService.queue,
    onSuccess: (data) => {
      queryClient.setQueryData(invitationKeys.all(cacheScope), data);
      queryClient.invalidateQueries({
        queryKey: invitationKeys.all(cacheScope),
      });
    },
  });
};

export const useRevokeInvitation = () => {
  const { cacheScope } = useAppWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invitationService.revoke,
    onSuccess: (data) => {
      queryClient.setQueryData(invitationKeys.all(cacheScope), data);
      queryClient.invalidateQueries({
        queryKey: invitationKeys.all(cacheScope),
      });
    },
  });
};

export const usePrepareInvitation = () =>
  useMutation({ mutationFn: invitationService.prepare });
