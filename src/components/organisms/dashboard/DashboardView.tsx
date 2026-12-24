"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/atoms/Logo";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { CategorySummaryCard } from "@/components/molecules/CategorySummaryCard";
import { HeroSummaryCard } from "@/components/molecules/HeroSummaryCard";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { MainPageHeader } from "@/components/molecules/MainPageHeader";
import { PeriodSwitcher } from "@/components/molecules/PeriodSwitcher";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { SummaryMetric } from "@/components/molecules/SummaryMetric";
import { TransactionRow } from "@/components/molecules/TransactionRow";
import { DashboardSkeleton } from "@/components/organisms/dashboard/DashboardSkeleton";
import { PATH } from "@/constants/paths";
import { useDashboardQuery } from "@/hooks/queries/useDashboard";
import { useDashboardInsight } from "@/hooks/queries/useDashboardInsight";
import { usePrefetchMainPages } from "@/hooks/queries/usePrefetchMainPages";
import {
  useHouseholdSettingsQuery,
  useUpdateHouseholdSettings,
} from "@/hooks/queries/useSettings";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { sizeTokens } from "@/theme";
import type { PeriodScope } from "@/types/domain";
import { formatCashflowStatusPill } from "@/utils/cashflow";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const DashboardView = () => {
  const workspace = useAppWorkspace();
  const isHousehold = workspace.mode === "household";
  const householdName = workspace.householdName ?? "Keuangan Keluarga";
  const [period, setPeriod] = useState<PeriodScope>("month");
  const { showSnackbar } = useSnackbar();
  const { data: settings, isFetching: settingsFetching } =
    useHouseholdSettingsQuery();
  const updateSettings = useUpdateHouseholdSettings();
  const { data, isLoading, error, isError, isFetching } =
    useDashboardQuery(period);

  usePrefetchMainPages(
    Boolean(data && settings && !isFetching && !settingsFetching && !isError),
  );

  const masked = settings?.privacyMasked ?? data?.privacyMasked ?? false;

  const togglePrivacy = () => {
    updateSettings.mutate(
      { privacyMasked: !masked },
      {
        onError: () => showSnackbar("Gagal mengubah mode privasi", "error"),
      },
    );
  };

  const insightQuery = useDashboardInsight(period);
  const insight = isUnavailableQueryData(insightQuery.error)
    ? undefined
    : insightQuery.data;

  const statusPill = data
    ? formatCashflowStatusPill(
        data.netCashflow,
        data.totalIncome,
        data.surplusPercent,
      )
    : null;

  const headerNode = (
    <MainPageHeader
      leftSlot={
        <Logo size="sm" subtitle={settings?.householdName ?? householdName} />
      }
      unreadCount={data?.unreadNotificationCount ?? 0}
      actions={
        <IconButton
          aria-label={masked ? "Tampilkan saldo" : "Sembunyikan saldo"}
          onClick={togglePrivacy}
          sx={styles.iconBtn}
        >
          {masked ? <EyeOff size={18} /> : <Eye size={18} />}
        </IconButton>
      }
    />
  );

  return (
    <Box sx={styles.root}>
      {headerNode}

      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<DashboardSkeleton />}
        label="Menyiapkan ringkasan..."
        subtitle="Memuat cashflow, kategori, dan transaksi terbaru"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">
            Gagal memuat ringkasan cashflow. Silakan coba muat ulang.
          </Alert>
        ) : (
          <>
            <PeriodSwitcher value={period} onChange={setPeriod} />

            <HeroSummaryCard
              title={data.periodLabel}
              amount={data.netCashflow}
              signed
              masked={masked}
              href={`${PATH.analytics}?period=${period}`}
              headerAccessory={
                statusPill && (
                  <StatusPill label={statusPill.label} tone={statusPill.tone} />
                )
              }
            >
              <Box sx={styles.heroSplit}>
                <SummaryMetric
                  label="Total Pemasukan"
                  value={data.totalIncome}
                  masked={masked}
                />
                <SummaryMetric
                  label="Total Pengeluaran"
                  value={data.totalExpense}
                  masked={masked}
                />
              </Box>
            </HeroSummaryCard>

            <AiCalloutBanner
              href={insight?.href ?? `${PATH.analytics}?period=${period}`}
              icon={<Sparkles size={13} />}
              badgeLabel={insight?.engine === "gemini" ? "AI Saran" : "Saran"}
            >
              {insight || insightQuery.isError ? (
                <Typography variant="caption" color="inherit">
                  {insight
                    ? masked
                      ? insight.privateInsight
                      : insight.insight
                    : "Tinjau ringkasan cashflow untuk melihat kondisi keuanganmu."}
                </Typography>
              ) : (
                <Skeleton variant="text" width="88%" height={16} />
              )}
            </AiCalloutBanner>

            <Box sx={styles.sectionBlock}>
              <SectionHeader title="Ringkasan Kategori" />
              <Box sx={styles.categoryGrid}>
                {data.categories.map((cat) => (
                  <CategorySummaryCard
                    key={cat.key}
                    item={cat}
                    href={`${PATH.transactions}?category=${cat.key}`}
                    masked={masked}
                  />
                ))}
              </Box>
            </Box>

            <Box sx={styles.sectionBlock}>
              <SectionHeader
                title="Transaksi Terbaru"
                action={{ label: "Lihat Semua", href: PATH.transactions }}
              />
              <Card sx={styles.txCard}>
                {data.recentTransactions.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada transaksi. Gunakan tombol tambah untuk mulai
                    mencatat.
                  </Typography>
                )}
                {data.recentTransactions.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    showDateInSubtitle={isHousehold}
                    masked={masked}
                  />
                ))}
              </Card>
            </Box>
          </>
        )}
      </LoadingContentGate>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  iconBtn: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
    bgcolor: "background.paper",
    color: "text.primary",
  },
  heroSplit: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  categoryGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 2,
  },
  txCard: {
    p: 2,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
});
// #endregion
