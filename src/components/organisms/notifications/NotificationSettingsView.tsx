"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import { CalendarClock, ChartPie, Sparkles, Users } from "lucide-react";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { PreferenceSwitchRow } from "@/components/molecules/PreferenceSwitchRow";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { NotificationSettingsSkeleton } from "@/components/organisms/notifications/NotificationSettingsSkeleton";
import {
  useNotificationSettingsQuery,
  useUpdateNotificationSettings,
} from "@/hooks/queries/useNotifications";
import { useSnackbar } from "@/hooks/useSnackbar";
import { sizeTokens } from "@/theme/tokens";
import type { NotificationSettings } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function NotificationSettingsView() {
  const { data, isLoading, error } = useNotificationSettingsQuery();
  const update = useUpdateNotificationSettings();
  const { showSnackbar } = useSnackbar();
  const change = (key: keyof NotificationSettings, checked: boolean) =>
    update.mutate(
      { [key]: checked },
      {
        onError: () =>
          showSnackbar("Gagal memperbarui pengaturan notifikasi", "error"),
      },
    );
  return (
    <Box sx={styles.root}>
      <PageHeader title="Pengaturan Notifikasi" showBack />
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<NotificationSettingsSkeleton />}
        label="Memuat preferensi..."
        compact
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat preferensi notifikasi.</Alert>
        ) : (
          <>
            <SectionHeader title="Pengingat" />
            <Card>
              <PreferenceSwitchRow
                label="Pengingat Jatuh Tempo H-3"
                description="Sebelum tanggal pembayaran"
                icon={
                  <PreferenceIcon tone="error">
                    <CalendarClock size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                }
                checked={data.dueReminderH3}
                disabled={update.isPending}
                onChange={(checked) => change("dueReminderH3", checked)}
              />
              <Divider />
              <PreferenceSwitchRow
                label="Peringatan budget"
                description="Mendekati atau melewati batas"
                icon={
                  <PreferenceIcon tone="warning">
                    <ChartPie size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                }
                checked={data.budgetAlerts}
                disabled={update.isPending}
                onChange={(checked) => change("budgetAlerts", checked)}
              />
            </Card>
            <SectionHeader title="Aktivitas & Insight" />
            <Card>
              <PreferenceSwitchRow
                label="Aktivitas anggota keluarga"
                description="Ringkasan transaksi anggota"
                icon={
                  <PreferenceIcon tone="info">
                    <Users size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                }
                checked={data.familyActivity}
                disabled={update.isPending}
                onChange={(checked) => change("familyActivity", checked)}
              />
              <Divider />
              <PreferenceSwitchRow
                label="Ringkasan Mingguan Kasin.ID"
                description="Insight keuangan setiap minggu"
                icon={
                  <PreferenceIcon tone="ai">
                    <Sparkles size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                }
                checked={data.weeklyAiSummary}
                disabled={update.isPending}
                onChange={(checked) => change("weeklyAiSummary", checked)}
              />
            </Card>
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
