"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import {
  CreditCard,
  GraduationCap,
  PiggyBank,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import type { ReactNode } from "react";
import { StatusPill } from "@/components/atoms/StatusPill";
import { HeroSummaryCard } from "@/components/molecules/HeroSummaryCard";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { BudgetMonthlySkeleton } from "@/components/organisms/budget/BudgetMonthlySkeleton";
import { ConfigureBudgetSheet } from "@/components/organisms/budget/ConfigureBudgetSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useMonthlyBudgetQuery } from "@/hooks/queries/useBudget";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { radiusTokens } from "@/theme";
import type { CategoryGroupKey } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
const CATEGORY_ICON_MAP: Record<CategoryGroupKey, ReactNode> = {
  operasional: <ShoppingBag size={16} />,
  cicilan: <CreditCard size={16} />,
  pendidikan: <GraduationCap size={16} />,
  saving: <PiggyBank size={16} />,
};
// #endregion

// #region MAIN RENDER
export const BudgetMonthlyPanel = () => {
  const { open } = useOverlayRoute();
  const { data: settings } = useHouseholdSettingsQuery();
  const { data, isLoading, error } = useMonthlyBudgetQuery();
  const masked = Boolean(settings?.privacyMasked);

  const allocation =
    data?.categories.reduce((sum, category) => sum + category.limit, 0) ?? 0;
  const allocationDifference = (data?.totalLimit ?? 0) - allocation;
  const unallocatedPositive = (data?.unallocatedIncome ?? 0) >= 0;

  return (
    <Box sx={styles.root}>
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<BudgetMonthlySkeleton />}
        compact
        label="Menyiapkan budget bulanan..."
        subtitle="Menyinkronkan realisasi dan batas aman harian"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat budget bulanan.</Alert>
        ) : (
          <>
            <HeroSummaryCard
              title={`Realisasi Budget · ${data.periodLabel}`}
              amount={data.totalRealized}
              masked={masked}
              headerAccessory={`${data.realizedPercent}% dari ${formatRupiah(data.totalLimit, { compact: true, masked })}`}
            >
              <Box sx={styles.trackLarge}>
                <Box
                  sx={{
                    ...styles.fillLarge,
                    width: `${Math.min(data.realizedPercent, 100)}%`,
                  }}
                />
              </Box>

              <Box sx={styles.heroPills}>
                <StatusPill
                  size="sm"
                  tone="neutral"
                  label={`Sisa ${data.remainingDays} Hari`}
                />
                <StatusPill
                  size="sm"
                  tone="success"
                  label={`Aman: ${formatRupiah(data.safeDailyLimit, { compact: true, masked })}/hari`}
                />
              </Box>
            </HeroSummaryCard>

            <Card sx={styles.configCard}>
              <Box sx={styles.configLeft}>
                <Box sx={styles.configIconBox}>
                  <SlidersHorizontal size={18} />
                </Box>
                <Box sx={styles.textStack}>
                  <Typography variant="body2Semibold">
                    Konfigurasi Budget Bulanan
                  </Typography>
                  <Typography
                    variant="caption"
                    color={
                      unallocatedPositive ? "text.secondary" : "error.main"
                    }
                  >
                    Limit{" "}
                    {formatRupiah(data.totalLimit, { compact: true, masked })}{" "}
                    dari{" "}
                    {formatRupiah(data.monthlyIncome, {
                      compact: true,
                      masked,
                    })}{" "}
                    · {unallocatedPositive ? "Sisa" : "Defisit"}{" "}
                    {formatRupiah(Math.abs(data.unallocatedIncome), {
                      compact: true,
                      masked,
                    })}
                  </Typography>
                </Box>
              </Box>
              <Button
                variant="outlined"
                color="primary"
                size="small"
                onClick={() =>
                  open({ [OVERLAY_PARAM.modal]: MODAL_NAME.configureBudget })
                }
                sx={styles.configButton}
              >
                Atur
              </Button>
            </Card>

            {allocationDifference !== 0 && (
              <Alert severity={allocationDifference < 0 ? "error" : "warning"}>
                {allocationDifference < 0
                  ? "Alokasi melebihi limit sebesar"
                  : "Limit belum teralokasi sebesar"}{" "}
                {formatRupiah(Math.abs(allocationDifference), { masked })}
              </Alert>
            )}

            <Box sx={styles.categoryStack}>
              {data.categories.map((category) => {
                const isOver =
                  category.limit > 0 && category.spent > category.limit;

                const rightSummaryLabel = `${formatRupiah(category.spent, { compact: true, masked })} / ${formatRupiah(category.limit, { compact: true, masked })} (${category.percentage}%)`;

                return (
                  <Card key={category.key} sx={styles.categoryCard}>
                    <Box sx={styles.categoryHeader}>
                      <Box
                        sx={(theme) => ({
                          ...styles.categoryLeft,
                          color: isOver
                            ? theme.palette.error.main
                            : theme.palette.category[category.key].text,
                        })}
                      >
                        {CATEGORY_ICON_MAP[category.key]}
                        <Typography variant="body2Semibold" color="inherit">
                          {category.label}
                        </Typography>
                      </Box>
                      <Typography
                        variant="labelSemibold"
                        color={
                          isOver
                            ? "error.main"
                            : `category.${category.key}.text`
                        }
                      >
                        {rightSummaryLabel}
                      </Typography>
                    </Box>

                    <Box
                      sx={(theme) => ({
                        ...styles.categoryTrack,
                        bgcolor:
                          theme.palette.category[category.key].track ??
                          theme.palette.grey[100],
                      })}
                    >
                      <Box
                        sx={(theme) => ({
                          ...styles.categoryFill,
                          width: `${Math.min(category.percentage, 100)}%`,
                          bgcolor: isOver
                            ? theme.palette.error.main
                            : theme.palette.category[category.key].bar,
                        })}
                      />
                    </Box>

                    {category.subCategories.length > 0 && (
                      <Box sx={styles.subList}>
                        {category.subCategories.map((sub) => (
                          <Box key={sub.name} sx={styles.subRow}>
                            <Typography variant="caption" color="text.primary">
                              {sub.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {formatRupiah(sub.spent, {
                                compact: true,
                                masked,
                              })}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    )}
                  </Card>
                );
              })}
            </Box>

            <ConfigureBudgetSheet budget={data} />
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
  textStack: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  trackLarge: {
    height: 8,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.100",
    overflow: "hidden",
  },
  fillLarge: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  heroPills: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    flexWrap: "wrap",
  },
  daysBadge: {
    px: 2,
    py: 0.5,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.100",
  },
  safeBadge: {
    px: 2,
    py: 0.5,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "success.light",
  },
  configCard: {
    p: 3,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  configLeft: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  configIconBox: {
    width: 38,
    height: 38,
    borderRadius: `${radiusTokens.sm}px`,
    bgcolor: "brand.pinkWash",
    border: 1,
    borderColor: "brand.babyPink",
    color: "primary.main",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  configButton: {
    borderRadius: `${radiusTokens.pill}px`,
    px: 2.5,
  },
  categoryStack: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  categoryCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  categoryHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  categoryLeft: {
    display: "flex",
    alignItems: "center",
    gap: 1.25,
  },
  categoryTrack: {
    height: 6,
    borderRadius: `${radiusTokens.pill}px`,
    overflow: "hidden",
  },
  categoryFill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
  },
  subList: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  subRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
});
// #endregion
