import {
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { notificationService } from "@/services/notification.service";
import type {
  DashboardSummaryResponse,
  NotificationListParams,
  NotificationSettings,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import { dashboardKeys, notificationKeys } from "./queryKeys";

export { notificationKeys };

const RECENT_NOTIFICATIONS_PARAMS: NotificationListParams = {
  view: "recent",
  readStatus: "all",
};

const fetchNotificationsAndSyncUnread = async (
  queryClient: QueryClient,
  cacheScope: string,
  params: NotificationListParams,
  mode: WorkspaceMode,
) => {
  const result = await notificationService.list(params, mode);
  queryClient.setQueriesData<DashboardSummaryResponse>(
    { queryKey: dashboardKeys.all(cacheScope) },
    (previous) =>
      previous
        ? { ...previous, unreadNotificationCount: result.unreadCount }
        : previous,
  );
  return result;
};

export const useNotificationsQuery = (params: NotificationListParams) => {
  const { mode, cacheScope } = useAppWorkspace();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: notificationKeys.list(cacheScope, params),
    queryFn: () =>
      fetchNotificationsAndSyncUnread(queryClient, cacheScope, params, mode),
    staleTime: 0,
    enabled: cacheScope !== "unscoped",
  });
};

export const useUnreadNotificationCount = (enabled = true) => {
  const { mode, cacheScope } = useAppWorkspace();
  const queryClient = useQueryClient();

  const cachedDashboardCount =
    queryClient
      .getQueriesData<DashboardSummaryResponse>({
        queryKey: dashboardKeys.all(cacheScope),
      })
      .find(([, summary]) => summary !== undefined)?.[1]
      ?.unreadNotificationCount ?? 0;

  const { data } = useQuery({
    queryKey: notificationKeys.list(cacheScope, RECENT_NOTIFICATIONS_PARAMS),
    queryFn: () =>
      fetchNotificationsAndSyncUnread(
        queryClient,
        cacheScope,
        RECENT_NOTIFICATIONS_PARAMS,
        mode,
      ),
    select: (result) => result.unreadCount,
    enabled: enabled && cacheScope !== "unscoped",
  });

  return data ?? cachedDashboardCount;
};

export const useNotificationHistoryQuery = (
  filters: NotificationListParams,
) => {
  const { mode, cacheScope } = useAppWorkspace();
  const params = { ...filters, view: "history" as const };
  return useInfiniteQuery({
    queryKey: notificationKeys.list(cacheScope, params),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      notificationService.list({ ...params, cursor: pageParam }, mode),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: cacheScope !== "unscoped",
  });
};

export const useNotificationSettingsQuery = () => {
  const { mode, cacheScope } = useAppWorkspace();
  return useQuery({
    queryKey: notificationKeys.settings(cacheScope),
    queryFn: () => notificationService.getSettings(mode),
    enabled: cacheScope !== "unscoped",
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: () => notificationService.markAllRead(mode),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: notificationKeys.all(cacheScope),
      });
      queryClient.invalidateQueries({
        queryKey: dashboardKeys.all(cacheScope),
      });
    },
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (id: string) => notificationService.markOneRead(id, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: notificationKeys.all(cacheScope),
      });
      queryClient.invalidateQueries({
        queryKey: dashboardKeys.all(cacheScope),
      });
    },
  });
};

export const useUpdateNotificationSettings = () => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  return useMutation({
    mutationFn: (payload: Partial<NotificationSettings>) =>
      notificationService.updateSettings(payload, mode),
    onSuccess: (settings) => {
      queryClient.setQueryData(notificationKeys.settings(cacheScope), settings);
      queryClient.invalidateQueries({
        queryKey: notificationKeys.all(cacheScope),
      });
      queryClient.invalidateQueries({
        queryKey: dashboardKeys.all(cacheScope),
      });
    },
  });
};
