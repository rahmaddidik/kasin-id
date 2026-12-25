"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  Pencil,
  PiggyBank,
  Plus,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { PlannerIcon } from "@/components/atoms/PlannerIcon";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { EmptyState } from "@/components/molecules/EmptyState";
import { HeroSummaryCard } from "@/components/molecules/HeroSummaryCard";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { BudgetPlannerSkeleton } from "@/components/organisms/budget/BudgetPlannerSkeleton";
import { PlannerDepositSheet } from "@/components/organisms/budget/PlannerDepositSheet";
import { PlannerFormSheet } from "@/components/organisms/budget/PlannerFormSheet";
import { PlannerUseSheet } from "@/components/organisms/budget/PlannerUseSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { usePlannerOverviewQuery } from "@/hooks/queries/useBudget";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { radiusTokens, sizeTokens } from "@/theme";
import type { PlannerIconKey, PlannerItem } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
const PLANNER_ACCENT_MAP: Record<
  PlannerIconKey,
  { bg: string; color: string; bar: string }
> = {
  plane: {
    bg: "brand.pinkWash",
    color: "primary.main",
    bar: "primary.main",
  },
  tent: {
    bg: "category.saving.bg",
    color: "category.saving.text",
    bar: "category.saving.bar",
  },
  car: {
    bg: "category.pendidikan.bg",
    color: "category.pendidikan.text",
    bar: "category.pendidikan.bar",
  },
  education: {
    bg: "category.operasional.bg",
    color: "category.operasional.text",
    bar: "category.operasional.bar",
  },
  sparkles: {
    bg: "brand.aiBg",
    color: "brand.aiPurple",
    bar: "brand.aiPurple",
  },
};
// #endregion

// #region MAIN RENDER
export const BudgetPlannerPanel = () => {
  const { open } = useOverlayRoute();
  const { data: settings } = useHouseholdSettingsQuery();
  const { data, isLoading, error } = usePlannerOverviewQuery();
  const [menuState, setMenuState] = useState<{
    anchorEl: HTMLElement;
    planner: PlannerItem;
  } | null>(null);
  const masked = Boolean(settings?.privacyMasked);

  const handleOpenDeposit = () => {
    if (!menuState) return;
    const plannerId = menuState.planner.id;
    setMenuState(null);
    open({
      [OVERLAY_PARAM.modal]: MODAL_NAME.plannerDeposit,
      [OVERLAY_PARAM.id]: plannerId,
    });
  };

  const handleOpenUse = () => {
    if (!menuState) return;
    const plannerId = menuState.planner.id;
    setMenuState(null);
    open({
      [OVERLAY_PARAM.modal]: MODAL_NAME.plannerUse,
      [OVERLAY_PARAM.id]: plannerId,
    });
  };

  return (
    <Box sx={styles.root}>
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<BudgetPlannerSkeleton />}
        compact
        label="Menyiapkan target planner..."
        subtitle="Mengambil progres tabungan & dana tujuan keluarga"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat target planner.</Alert>
        ) : (
          <>
            <HeroSummaryCard
              title={`Total Dana Planner (${data.planners.length} Target)`}
              amount={data.totalCollected}
              masked={masked}
              amountSuffix={`dari ${formatRupiah(data.totalTarget, { compact: true, masked })} (${data.overallPercent}%)`}
            >
              <Box sx={styles.embeddedQuotaBar}>
                <Box sx={styles.embeddedQuotaLeft}>
                  <PiggyBank size={16} />
                  <Typography variant="caption" color="text.primary">
                    Realisasi Saving Bulan Ini
                  </Typography>
                </Box>
                <Typography variant="labelSemibold" color="primary.main">
                  {formatRupiah(data.savingRealized, { masked })} /{" "}
                  {formatRupiah(data.savingLimit, { compact: true, masked })}
                </Typography>
              </Box>
            </HeroSummaryCard>

            <Box sx={styles.sectionBlock}>
              <SectionHeader
                title={`Daftar Planner (${data.planners.length})`}
                action={{
                  label: "Tambah Planner",
                  icon: Plus,
                  onClick: () =>
                    open({ [OVERLAY_PARAM.modal]: MODAL_NAME.plannerForm }),
                }}
              />
              <Box sx={styles.plannerList}>
                {data.planners.length === 0 && (
                  <EmptyState
                    icon={<PiggyBank size={20} />}
                    title="Belum ada target planner"
                    description="Buat target tabungan keluarga seperti dana liburan, pendidikan, atau dana darurat."
                  />
                )}
                {data.planners.map((planner) => {
                  const pct =
                    planner.targetAmount > 0
                      ? Math.round(
                          (planner.currentAmount / planner.targetAmount) * 100,
                        )
                      : 0;
                  const accent = PLANNER_ACCENT_MAP[planner.iconKey];

                  return (
                    <Card key={planner.id} sx={styles.plannerCard}>
                      <Box sx={styles.plannerTop}>
                        <Box sx={styles.plannerIdentity}>
                          <Box
                            sx={{
                              ...styles.iconBox,
                              bgcolor: accent.bg,
                              color: accent.color,
                            }}
                          >
                            <PlannerIcon iconKey={planner.iconKey} size={18} />
                          </Box>
                          <Box sx={styles.textStack}>
                            <Typography variant="body2Semibold">
                              {planner.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {planner.description}
                            </Typography>
                          </Box>
                        </Box>
                        <IconButton
                          aria-label={`Edit ${planner.name}`}
                          size="small"
                          onClick={() =>
                            open({
                              [OVERLAY_PARAM.modal]: MODAL_NAME.plannerForm,
                              [OVERLAY_PARAM.id]: planner.id,
                            })
                          }
                          sx={styles.editIconButton}
                        >
                          <Pencil size={15} />
                        </IconButton>
                      </Box>

                      <Box sx={styles.trackSmall}>
                        <Box
                          sx={{
                            ...styles.fillSmall,
                            width: `${Math.min(pct, 100)}%`,
                            bgcolor: accent.bar,
                          }}
                        />
                      </Box>

                      <Box sx={styles.plannerBottom}>
                        <Box sx={styles.plannerBottomCopy}>
                          <Typography variant="caption" color="text.primary">
                            {formatRupiah(planner.currentAmount, {
                              compact: true,
                              masked,
                            })}{" "}
                            /{" "}
                            {formatRupiah(planner.targetAmount, {
                              compact: true,
                              masked,
                            })}{" "}
                            ({pct}%) · {planner.targetMonthLabel}
                          </Typography>
                          {planner.accountAllocations &&
                            planner.accountAllocations.length > 0 && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Disimpan di:{" "}
                                {planner.accountAllocations
                                  .map(
                                    (alloc) =>
                                      `${alloc.accountName} ${formatRupiah(alloc.amount, { compact: true, masked })}`,
                                  )
                                  .join(" · ")}
                              </Typography>
                            )}
                        </Box>
                        <Button
                          variant="text"
                          size="small"
                          endIcon={<ChevronDown size={15} />}
                          sx={styles.manageButton}
                          onClick={(event) =>
                            setMenuState({
                              anchorEl: event.currentTarget,
                              planner,
                            })
                          }
                        >
                          Kelola Dana
                        </Button>
                      </Box>
                    </Card>
                  );
                })}
              </Box>
            </Box>

            <AiCalloutBanner icon={<Sparkles size={16} />}>
              <Typography variant="caption" color="brand.aiText">
                Setoran ke tiap planner bisa langsung dicatat dari alokasi
                Budget Saving bulanan.
              </Typography>
            </AiCalloutBanner>

            <PlannerFormSheet
              planners={data.planners}
              savingAvailableQuota={data.savingAvailableQuota}
            />
            <PlannerDepositSheet
              planners={data.planners}
              savingRealized={data.savingRealized}
              savingAvailableQuota={data.savingAvailableQuota}
            />
            <PlannerUseSheet planners={data.planners} />

            <Menu
              open={Boolean(menuState)}
              anchorEl={menuState?.anchorEl}
              onClose={() => setMenuState(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{ paper: { sx: styles.actionMenuPaper } }}
            >
              <MenuItem onClick={handleOpenDeposit}>
                <ListItemIcon>
                  <ArrowDownToLine size={16} />
                </ListItemIcon>
                <ListItemText
                  primary="Setor Dana"
                  secondary="Tambah dari kuota Saving bulanan"
                />
              </MenuItem>
              <MenuItem
                onClick={handleOpenUse}
                disabled={(menuState?.planner.currentAmount ?? 0) <= 0}
              >
                <ListItemIcon>
                  <ArrowUpFromLine size={16} />
                </ListItemIcon>
                <ListItemText
                  primary="Gunakan Dana"
                  secondary="Pakai dana terkumpul (di luar budget)"
                />
              </MenuItem>
            </Menu>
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
  embeddedQuotaBar: {
    px: 2,
    py: 1.25,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.pinkWash",
    border: 1,
    borderColor: "brand.babyPink",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  embeddedQuotaLeft: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    color: "primary.main",
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  plannerList: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  plannerCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  plannerTop: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 1.5,
  },
  plannerIdentity: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: `${radiusTokens.sm}px`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  editIconButton: {
    borderRadius: `${radiusTokens.sm}px`,
    border: 1,
    borderColor: "divider",
    color: "primary.main",
    width: sizeTokens.controlHeightSmall,
    height: sizeTokens.controlHeightSmall,
  },
  trackSmall: {
    height: 6,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.100",
    overflow: "hidden",
  },
  fillSmall: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
  },
  plannerBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  plannerBottomCopy: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  manageButton: {
    flexShrink: 0,
    whiteSpace: "nowrap",
  },
  actionMenuPaper: {
    minWidth: 230,
  },
});
// #endregion
