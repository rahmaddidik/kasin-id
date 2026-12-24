"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardActions from "@mui/material/CardActions";
import Typography from "@mui/material/Typography";
import { CalendarClock, Pencil, Plus } from "lucide-react";
import { HeroSummaryCard } from "@/components/molecules/HeroSummaryCard";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { SummaryMetric } from "@/components/molecules/SummaryMetric";
import { DebtDashboardSkeleton } from "@/components/organisms/assets/DebtDashboardSkeleton";
import { DebtFormSheet } from "@/components/organisms/assets/DebtFormSheet";
import { PayDebtSheet } from "@/components/organisms/assets/PayDebtSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useDebtOverviewQuery } from "@/hooks/queries/useDebts";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { radiusTokens } from "@/theme";
import { formatDebtDueDate } from "@/utils/dateFormat";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const DebtDashboardPanel = () => {
  const { open } = useOverlayRoute();
  const { data: settings } = useHouseholdSettingsQuery();
  const { data, isLoading, error } = useDebtOverviewQuery();
  const masked = Boolean(settings?.privacyMasked);

  const hasIncome = (data?.monthlyIncome ?? 0) > 0;
  const dtiHealthy = hasIncome && (data?.dtiRatioPercent ?? 0) < 30;

  return (
    <Box sx={styles.root}>
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<DebtDashboardSkeleton />}
        compact
        label="Menyiapkan data cicilan..."
        subtitle="Menghitung sisa hutang, tenor, dan rasio DTI"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat ringkasan cicilan.</Alert>
        ) : (
          <>
            <HeroSummaryCard
              title="Total Sisa Angsuran Keluarga"
              amount={data.totalRemainingDebt}
              amountColor="error"
              masked={masked}
            >
              <Box sx={styles.splitRow}>
                <SummaryMetric
                  label="Cicilan / Bulan"
                  value={data.totalMonthlyInstallment}
                  masked={masked}
                />
                <SummaryMetric
                  label="DTI Ratio (Ideal <30%)"
                  value={
                    hasIncome
                      ? `${data.dtiRatioPercent}% · ${dtiHealthy ? "Sehat" : "Waspada"}`
                      : "Belum ada pemasukan"
                  }
                  tone={dtiHealthy ? "success" : "error"}
                />
              </Box>
            </HeroSummaryCard>

            {data.upcomingDue && (
              <Card sx={styles.dueCard}>
                <Box sx={styles.dueIcon}>
                  <CalendarClock size={18} />
                </Box>
                <Box sx={styles.dueMeta}>
                  <Typography variant="labelSemibold" color="warning.main">
                    Tagihan Berikutnya · Jatuh Tempo {data.upcomingDue.dueLabel}
                  </Typography>
                  <Typography variant="caption" color="text.primary">
                    {data.upcomingDue.name} ·{" "}
                    {formatRupiah(data.upcomingDue.monthlyInstallment, {
                      masked,
                    })}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={() =>
                    open({
                      [OVERLAY_PARAM.modal]: MODAL_NAME.payDebt,
                      [OVERLAY_PARAM.id]: data.upcomingDue?.id ?? "",
                    })
                  }
                >
                  Bayar
                </Button>
              </Card>
            )}

            <Box sx={styles.sectionBlock}>
              <SectionHeader
                title={`Daftar Cicilan (${data.debts.length})`}
                action={{
                  label: "Tambah Cicilan",
                  icon: Plus,
                  onClick: () =>
                    open({ [OVERLAY_PARAM.modal]: MODAL_NAME.debtForm }),
                }}
              />

              <Box sx={styles.debtStack}>
                {data.debts.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada jadwal cicilan.
                  </Typography>
                )}
                {data.debts.map((debt) => {
                  const pct =
                    debt.totalTenor > 0
                      ? Math.round((debt.paidTenor / debt.totalTenor) * 100)
                      : 0;
                  const isPaidOff =
                    debt.paidTenor >= debt.totalTenor ||
                    debt.remainingPrincipal <= 0;
                  const dueDateDisplay = isPaidOff
                    ? null
                    : formatDebtDueDate(debt);

                  return (
                    <Card key={debt.id} sx={styles.debtCard}>
                      <CardActionArea
                        disabled={
                          isPaidOff ||
                          (debt.paymentCycles?.every((cycle) => cycle.paid) ??
                            false)
                        }
                        onClick={() =>
                          open({
                            [OVERLAY_PARAM.modal]: MODAL_NAME.payDebt,
                            [OVERLAY_PARAM.id]: debt.id,
                          })
                        }
                        sx={styles.debtAction}
                      >
                        <Box sx={styles.debtTop}>
                          <Typography variant="body2Semibold">
                            {debt.name}
                          </Typography>
                          <Typography
                            variant="body2Semibold"
                            color="error.main"
                          >
                            {formatRupiah(debt.monthlyInstallment, {
                              compact: true,
                              masked,
                            })}
                            /bln
                          </Typography>
                        </Box>
                        <Box sx={styles.track}>
                          <Box sx={{ ...styles.fill, width: `${pct}%` }} />
                        </Box>
                        <Box sx={styles.debtBottom}>
                          <Typography variant="caption" color="text.secondary">
                            {isPaidOff
                              ? "Lunas"
                              : `Tenor ${debt.paidTenor}/${debt.totalTenor} bln (${pct}%)`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Sisa{" "}
                            {formatRupiah(debt.remainingPrincipal, {
                              compact: true,
                              masked,
                            })}
                          </Typography>
                        </Box>
                      </CardActionArea>
                      <CardActions disableSpacing sx={styles.debtActions}>
                        {dueDateDisplay ? (
                          <Typography variant="caption" color="text.secondary">
                            Jatuh Tempo: {dueDateDisplay}
                          </Typography>
                        ) : (
                          <Box />
                        )}
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<Pencil size={14} />}
                          aria-label={`Edit cicilan ${debt.name}`}
                          onClick={() =>
                            open({
                              [OVERLAY_PARAM.modal]: MODAL_NAME.debtForm,
                              [OVERLAY_PARAM.id]: debt.id,
                            })
                          }
                        >
                          Edit
                        </Button>
                      </CardActions>
                    </Card>
                  );
                })}
              </Box>
            </Box>

            <DebtFormSheet
              debts={data.debts}
              currentMonthlyDebt={data.totalMonthlyInstallment}
              monthlyIncome={data.monthlyIncome}
            />
            <PayDebtSheet debts={data.debts} />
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
  splitRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  dueCard: {
    p: 3,
    bgcolor: "category.pendidikan.bg",
    borderColor: "category.pendidikan.border",
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  dueIcon: {
    width: 36,
    height: 36,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "background.paper",
    color: "warning.main",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  dueMeta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  debtStack: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  debtActions: {
    justifyContent: "space-between",
    alignItems: "center",
    gap: 2,
    px: 3,
    pt: 0,
  },
  debtCard: {
    borderRadius: `${radiusTokens.lg}px`,
  },
  debtAction: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2,
  },
  debtTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  track: {
    height: 6,
    width: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "error.light",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  debtBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
// #endregion
