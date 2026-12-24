"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { ArrowLeftRight, Plus } from "lucide-react";
import { Fragment } from "react";
import { AccountBadgeRow } from "@/components/molecules/AccountBadgeRow";
import { HeroSummaryCard } from "@/components/molecules/HeroSummaryCard";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { AccountFormSheet } from "@/components/organisms/assets/AccountFormSheet";
import { AssetListSkeleton } from "@/components/organisms/assets/AssetListSkeleton";
import { TransferAssetSheet } from "@/components/organisms/assets/TransferAssetSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useAssetOverviewQuery } from "@/hooks/queries/useAssets";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { radiusTokens } from "@/theme";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const AssetListPanel = () => {
  const { open } = useOverlayRoute();
  const { data: settings } = useHouseholdSettingsQuery();
  const { data, isLoading, error } = useAssetOverviewQuery();
  const masked = Boolean(settings?.privacyMasked);

  const bankAccounts = data
    ? data.accounts.filter((acc) => acc.kind === "bank")
    : [];
  const uncategorizedAccounts = data
    ? data.accounts.filter((acc) => acc.kind === "other")
    : [];
  const otherAccounts = data
    ? data.accounts.filter((acc) => acc.kind !== "bank" && acc.kind !== "other")
    : [];

  return (
    <Box sx={styles.root}>
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<AssetListSkeleton />}
        compact
        label="Menyiapkan daftar aset..."
        subtitle="Memuat saldo rekening bank, investasi, dan e-wallet"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat daftar aset & rekening.</Alert>
        ) : (
          <>
            <HeroSummaryCard
              title={`Total Semua Aset (${data.includedCount} Akun)`}
              amount={data.totalNetWorth}
              masked={masked}
              headerAccessory={
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  startIcon={<ArrowLeftRight size={14} />}
                  onClick={() =>
                    open({ [OVERLAY_PARAM.modal]: MODAL_NAME.transferAsset })
                  }
                >
                  <Typography
                    variant="labelSemibold"
                    component="span"
                    color="inherit"
                  >
                    Transfer Aset
                  </Typography>
                </Button>
              }
            >
              <Box
                sx={
                  data.otherTotal > 0
                    ? styles.breakdownGridFour
                    : styles.breakdownGrid
                }
              >
                <Box sx={styles.breakdownChip}>
                  <Typography variant="labelSemibold" color="grey.700">
                    Bank{" "}
                    {formatRupiah(data.bankTotal, {
                      compact: true,
                      masked,
                      withoutPrefix: true,
                    })}
                  </Typography>
                </Box>
                <Box sx={styles.breakdownChip}>
                  <Typography variant="labelSemibold" color="grey.700">
                    Investasi{" "}
                    {formatRupiah(data.investmentTotal, {
                      compact: true,
                      masked,
                      withoutPrefix: true,
                    })}
                  </Typography>
                </Box>
                <Box sx={styles.breakdownChip}>
                  <Typography variant="labelSemibold" color="grey.700">
                    Wallet{" "}
                    {formatRupiah(data.ewalletTotal + data.cashTotal, {
                      compact: true,
                      masked,
                      withoutPrefix: true,
                    })}
                  </Typography>
                </Box>
                {data.otherTotal > 0 && (
                  <Box sx={styles.breakdownChip}>
                    <Typography variant="labelSemibold" color="grey.700">
                      Lainnya{" "}
                      {formatRupiah(data.otherTotal, {
                        compact: true,
                        masked,
                        withoutPrefix: true,
                      })}
                    </Typography>
                  </Box>
                )}
              </Box>
            </HeroSummaryCard>

            {uncategorizedAccounts.length > 0 && (
              <Box sx={styles.sectionBlock}>
                <SectionHeader
                  title={`Belum Dikategorikan (${uncategorizedAccounts.length})`}
                  action={{
                    label: "Tambah Akun",
                    icon: Plus,
                    onClick: () =>
                      open({ [OVERLAY_PARAM.modal]: MODAL_NAME.accountForm }),
                  }}
                />
                <Card sx={styles.listCard}>
                  {uncategorizedAccounts.map((acc, index) => (
                    <Fragment key={acc.id}>
                      {index > 0 && <Divider sx={styles.rowDivider} />}
                      <AccountBadgeRow
                        account={acc}
                        masked={masked}
                        onClick={() =>
                          open({
                            [OVERLAY_PARAM.modal]: MODAL_NAME.accountForm,
                            [OVERLAY_PARAM.id]: acc.id,
                          })
                        }
                      />
                    </Fragment>
                  ))}
                </Card>
              </Box>
            )}

            <Box sx={styles.sectionBlock}>
              <SectionHeader
                title={`Rekening Bank (${bankAccounts.length})`}
                action={
                  uncategorizedAccounts.length === 0
                    ? {
                        label: "Tambah Akun",
                        icon: Plus,
                        onClick: () =>
                          open({
                            [OVERLAY_PARAM.modal]: MODAL_NAME.accountForm,
                          }),
                      }
                    : undefined
                }
              />
              <Card sx={styles.listCard}>
                {bankAccounts.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada rekening bank terhubung.
                  </Typography>
                ) : (
                  bankAccounts.map((acc, index) => (
                    <Fragment key={acc.id}>
                      {index > 0 && <Divider sx={styles.rowDivider} />}
                      <AccountBadgeRow
                        account={acc}
                        masked={masked}
                        onClick={() =>
                          open({
                            [OVERLAY_PARAM.modal]: MODAL_NAME.accountForm,
                            [OVERLAY_PARAM.id]: acc.id,
                          })
                        }
                      />
                    </Fragment>
                  ))
                )}
              </Card>
            </Box>

            <Box sx={styles.sectionBlock}>
              <SectionHeader
                title={`Investasi & E-Wallet (${otherAccounts.length})`}
              />
              <Card sx={styles.listCard}>
                {otherAccounts.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Belum ada akun investasi, e-wallet, atau tunai.
                  </Typography>
                ) : (
                  otherAccounts.map((acc, index) => (
                    <Fragment key={acc.id}>
                      {index > 0 && <Divider sx={styles.rowDivider} />}
                      <AccountBadgeRow
                        account={acc}
                        masked={masked}
                        onClick={() =>
                          open({
                            [OVERLAY_PARAM.modal]: MODAL_NAME.accountForm,
                            [OVERLAY_PARAM.id]: acc.id,
                          })
                        }
                      />
                    </Fragment>
                  ))
                )}
              </Card>
            </Box>

            <AccountFormSheet
              accounts={data.accounts}
              currentNetWorth={data.totalNetWorth}
            />
            <TransferAssetSheet accounts={data.accounts} />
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
  breakdownGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 1.5,
  },
  breakdownGridFour: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: 1.5,
  },
  breakdownChip: {
    py: 1,
    px: 2,
    borderRadius: `${radiusTokens.sm}px`,
    bgcolor: "grey.100",
    border: "1px solid",
    borderColor: "divider",
    textAlign: "center",
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  listCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  rowDivider: {
    borderColor: "grey.100",
  },
});
// #endregion
