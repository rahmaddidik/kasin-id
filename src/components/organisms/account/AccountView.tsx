"use client";

// #region IMPORT
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import ListItemButton from "@mui/material/ListItemButton";
import Skeleton from "@mui/material/Skeleton";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import {
  Bell,
  ChartPie,
  ChevronDown,
  ChevronRight,
  EyeOff,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { StatusPill } from "@/components/atoms/StatusPill";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import { AccountSignOut } from "@/components/molecules/AccountSignOut";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { PreferenceSwitchRow } from "@/components/molecules/PreferenceSwitchRow";
import { AccountSkeleton } from "@/components/organisms/account/AccountSkeleton";
import { HouseholdSettingsForm } from "@/components/organisms/account/HouseholdSettingsForm";
import { HouseholdSwitcher } from "@/components/organisms/account/HouseholdSwitcher";
import { PATH } from "@/constants/paths";
import { useAssetOverviewQuery } from "@/hooks/queries/useAssets";
import {
  useHouseholdSettingsQuery,
  useUpdateHouseholdSettings,
} from "@/hooks/queries/useSettings";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { sizeTokens } from "@/theme/tokens";
import type { HouseholdMembership } from "@/types/workspace";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
interface AccountViewProps {
  memberships?: HouseholdMembership[];
}
// #endregion

// #region MAIN RENDER
export function AccountView({ memberships = [] }: AccountViewProps) {
  const { mode, profile, role, householdId } = useAppWorkspace();
  const { data: settings, isLoading, error } = useHouseholdSettingsQuery();
  const { data: assets, isPending: assetsPending } = useAssetOverviewQuery();
  const updateSettings = useUpdateHouseholdSettings();
  const { showSnackbar } = useSnackbar();
  const masked = settings?.privacyMasked ?? false;
  const activeMemberships = settings?.memberships ?? memberships;

  return (
    <Box sx={styles.root}>
      <PageHeader title="Akun & Pengaturan" showBack backFallback={PATH.home} />
      <Box sx={styles.profile}>
        <UserAvatar large />
        <Box sx={styles.profileDetails}>
          <Box sx={styles.nameRow}>
            <Typography variant="h3" sx={styles.name}>
              {profile?.name || "Pengguna Kasin.ID"}
            </Typography>
            <StatusPill
              size="sm"
              tone="brand"
              label={
                mode === "demo"
                  ? "Demo"
                  : role === "owner"
                    ? "Pemilik"
                    : "Anggota"
              }
            />
          </Box>
          {profile?.email && (
            <Typography variant="body2" color="text.secondary" noWrap>
              {profile.email}
            </Typography>
          )}
        </Box>
      </Box>

      <LoadingContentGate
        isLoading={isLoading && !settings}
        skeleton={<AccountSkeleton />}
        compact
        label="Memuat pengaturan..."
      >
        {isUnavailableQueryData(error) || !settings ? (
          <Alert severity="error">Gagal memuat pengaturan buku kas.</Alert>
        ) : (
          <>
            {mode === "household" && (
              <HouseholdSwitcher
                memberships={activeMemberships}
                activeHouseholdId={householdId}
              />
            )}
            <Card>
              <HouseholdHero>
                <Box sx={styles.heroText}>
                  <Typography variant="subtitle2" color="primary.dark">
                    {settings.householdName}
                  </Typography>
                  <Box sx={styles.balance}>
                    <Typography variant="caption" color="text.secondary">
                      Total aset
                    </Typography>
                    <Typography variant="metricLg">
                      {assets ? (
                        formatRupiah(assets.totalNetWorth, { masked })
                      ) : assetsPending ? (
                        <Skeleton variant="rounded" width={156} height={28} />
                      ) : (
                        "—"
                      )}
                    </Typography>
                  </Box>
                </Box>
                <PreferenceIcon>
                  <Wallet size={sizeTokens.iconSize} />
                </PreferenceIcon>
              </HouseholdHero>
              <Box sx={styles.details}>
                {[
                  {
                    label: "Pendapatan bulanan",
                    value:
                      settings.estimatedMonthlyIncome == null
                        ? "Belum diatur"
                        : formatRupiah(settings.estimatedMonthlyIncome, {
                            masked,
                          }),
                  },
                  {
                    label: "Awal siklus bulanan",
                    value: `Tanggal ${settings.cutoffDay}`,
                  },
                  {
                    label: "Anggota keluarga",
                    value:
                      settings.memberCount == null
                        ? "—"
                        : `${settings.memberCount} orang`,
                  },
                ].map(({ label, value }, index) => (
                  <Box key={label}>
                    {index > 0 && <Divider />}
                    <Box sx={styles.detailRow}>
                      <Typography variant="body2" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="body2Semibold" sx={styles.value}>
                        {value}
                      </Typography>
                    </Box>
                  </Box>
                ))}
                {(mode === "demo" || role === "owner") && (
                  <Accordion disableGutters elevation={0}>
                    <AccordionSummary
                      expandIcon={
                        <ChevronDown size={sizeTokens.iconSizeSmall} />
                      }
                      sx={{ p: 0 }}
                    >
                      <Typography variant="body2Semibold">
                        Ubah buku kas
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ p: 0 }}>
                      <HouseholdSettingsForm settings={settings} />
                    </AccordionDetails>
                  </Accordion>
                )}
              </Box>
            </Card>

            <Box sx={styles.preferences}>
              <Typography variant="h3">Pengaturan</Typography>
              <Card>
                <PreferenceSwitchRow
                  label="Sembunyikan saldo"
                  description="Samarkan nominal di layar"
                  icon={
                    <PreferenceIcon>
                      <EyeOff size={sizeTokens.iconSize} />
                    </PreferenceIcon>
                  }
                  checked={masked}
                  disabled={updateSettings.isPending}
                  onChange={(checked) =>
                    updateSettings.mutate(
                      { privacyMasked: checked },
                      {
                        onError: () =>
                          showSnackbar("Gagal mengubah mode privasi", "error"),
                      },
                    )
                  }
                />
                <Divider />
                <ListItemButton
                  component={Link}
                  href={PATH.accountCategories}
                  sx={styles.preferenceRow}
                >
                  <PreferenceIcon tone="info">
                    <ChartPie size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                  <Box sx={styles.preferenceText}>
                    <Typography variant="body2Semibold">
                      Kategori transaksi
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Pengeluaran dan pemasukan
                    </Typography>
                  </Box>
                  <ChevronRight size={sizeTokens.iconSizeSmall} />
                </ListItemButton>
                <Divider />
                <ListItemButton
                  component={Link}
                  href={PATH.accountNotificationSettings}
                  sx={styles.preferenceRow}
                >
                  <PreferenceIcon>
                    <Bell size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                  <Box sx={styles.preferenceText}>
                    <Typography variant="body2Semibold">Notifikasi</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Atur pengingat dan aktivitas
                    </Typography>
                  </Box>
                  <ChevronRight size={sizeTokens.iconSizeSmall} />
                </ListItemButton>
                {mode === "household" && role === "owner" && (
                  <>
                    <Divider />
                    <ListItemButton
                      component={Link}
                      href={PATH.accountInvitations}
                      sx={styles.preferenceRow}
                    >
                      <PreferenceIcon tone="info">
                        <Users size={sizeTokens.iconSize} />
                      </PreferenceIcon>
                      <Box sx={styles.preferenceText}>
                        <Typography variant="body2Semibold">
                          Undangan keluarga
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Undang dan lihat status anggota
                        </Typography>
                      </Box>
                      <ChevronRight size={sizeTokens.iconSizeSmall} />
                    </ListItemButton>
                  </>
                )}
              </Card>
              <Typography
                variant="caption"
                color="text.secondary"
                align="center"
              >
                {(settings.currencyCode ?? "IDR") === "IDR"
                  ? "Rupiah (IDR)"
                  : settings.currencyCode}
                {settings.timezone &&
                  ` · ${settings.timezone === "Asia/Jakarta" ? "Waktu Indonesia Barat" : settings.timezone}`}
              </Typography>
            </Box>
          </>
        )}
      </LoadingContentGate>

      <Box sx={styles.logout}>
        <AccountSignOut showSwitchAccount={mode === "household"} />
      </Box>
    </Box>
  );
}
// #endregion

// #region STYLES
const HouseholdHero = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.brand.pinkWash,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing(3),
  padding: theme.spacing(4),
}));

const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 4, pb: 4 },
  profile: { display: "flex", alignItems: "center", gap: 3, pt: 1 },
  profileDetails: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  nameRow: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 1.5,
  },
  name: { minWidth: 0, flex: "1 1 auto", overflowWrap: "anywhere" },
  heroText: { minWidth: 0, flex: 1 },
  balance: { display: "flex", flexDirection: "column", gap: 0.5, mt: 2 },
  details: { px: 4, py: 1 },
  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 2,
    py: 3,
  },
  value: { textAlign: "right", overflowWrap: "anywhere" },
  preferences: { display: "flex", flexDirection: "column", gap: 2.5 },
  preferenceRow: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    px: 3.5,
    py: 3,
  },
  preferenceText: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  logout: { mt: 3 },
});
// #endregion
