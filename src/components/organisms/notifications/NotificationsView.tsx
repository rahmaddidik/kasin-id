"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import { BellOff, ChevronRight, Settings } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/molecules/EmptyState";
import { FilterChipRow } from "@/components/molecules/FilterChipRow";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { NotificationActivityList } from "@/components/organisms/notifications/NotificationActivityList";
import { NotificationAttention } from "@/components/organisms/notifications/NotificationAttention";
import { NotificationsSkeleton } from "@/components/organisms/notifications/NotificationsSkeleton";
import { PATH } from "@/constants/paths";
import {
  useMarkAllNotificationsRead,
  useNotificationsQuery,
} from "@/hooks/queries/useNotifications";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { sizeTokens } from "@/theme/tokens";
import { getReferenceNow } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function NotificationsView() {
  const { mode } = useAppWorkspace();
  const { data: householdSettings } = useHouseholdSettingsQuery();
  const { showSnackbar } = useSnackbar();
  const [readStatus, setReadStatus] = useState<"all" | "unread">("all");
  const { data, isLoading, error } = useNotificationsQuery({
    view: "recent",
    readStatus,
  });
  const markAll = useMarkAllNotificationsRead();
  const now = mode === "demo" ? getReferenceNow() : new Date();
  const masked = householdSettings?.privacyMasked ?? true;
  const historyHref =
    readStatus === "unread"
      ? `${PATH.notificationHistory}?status=unread`
      : PATH.notificationHistory;

  return (
    <Box sx={styles.root}>
      <PageHeader
        title="Notifikasi"
        showBack
        rightSlot={
          <IconButton
            component={Link}
            href={PATH.accountNotificationSettings}
            aria-label="Pengaturan notifikasi"
          >
            <Settings size={sizeTokens.iconSize} />
          </IconButton>
        }
      />
      <FilterChipRow
        options={[
          { value: "all", label: "Semua" },
          {
            value: "unread",
            label: `Belum dibaca${data?.unreadCount ? ` (${data.unreadCount})` : ""}`,
          },
        ]}
        value={readStatus}
        onChange={setReadStatus}
      />
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<NotificationsSkeleton />}
        compact
        label="Memuat notifikasi..."
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat notifikasi.</Alert>
        ) : (
          <>
            <NotificationAttention
              reminders={data.dueReminders}
              budgetAlerts={data.budgetAlerts}
              masked={masked}
            />
            <SectionHeader
              title="Aktivitas Terbaru"
              action={{
                label: "Tandai Semua Dibaca",
                disabled: !data.unreadCount || markAll.isPending,
                onClick: () =>
                  markAll.mutate(undefined, {
                    onSuccess: () => {
                      setReadStatus("unread");
                      showSnackbar("Semua notifikasi ditandai sudah dibaca");
                    },
                    onError: () =>
                      showSnackbar(
                        "Gagal menandai semua notifikasi sudah dibaca",
                        "error",
                      ),
                  }),
              }}
            />
            {data.items.length ? (
              <NotificationActivityList
                items={data.items}
                now={now}
                masked={masked}
              />
            ) : (
              <EmptyState
                icon={<BellOff size={sizeTokens.iconSize} />}
                title={
                  readStatus === "unread" && !data.unreadCount
                    ? "Semua sudah dibaca"
                    : "Belum ada aktivitas terbaru"
                }
                description={
                  readStatus === "unread" && !data.unreadCount
                    ? "Kamu sudah melihat semua notifikasi."
                    : "Aktivitas dan insight baru akan tampil di sini."
                }
              />
            )}
            <Button
              component={Link}
              href={historyHref}
              variant="outlined"
              fullWidth
              endIcon={<ChevronRight size={sizeTokens.iconSizeSmall} />}
            >
              Lihat Riwayat Notifikasi
            </Button>
          </>
        )}
      </LoadingContentGate>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { flex: 1, display: "flex", flexDirection: "column", gap: 3, pb: 6 },
});
// #endregion
