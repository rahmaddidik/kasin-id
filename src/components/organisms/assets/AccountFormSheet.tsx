"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FilterChipRow } from "@/components/molecules/FilterChipRow";
import { FormTextField } from "@/components/molecules/FormTextField";
import { AccountBadgeColorPicker } from "@/components/organisms/assets/AccountBadgeColorPicker";
import { BalanceChangeDialog } from "@/components/organisms/assets/BalanceChangeDialog";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import {
  ASSET_KIND_OPTIONS,
  DEFAULT_BADGE_COLOR_BY_KIND,
} from "@/constants/assets";
import {
  GLOBAL_SHEET,
  MODAL_NAME,
  OVERLAY_PARAM,
  QUICK_INPUT_MODE,
} from "@/constants/overlays";
import {
  useCreateAccountMutation,
  useDeleteAccountMutation,
  useUpdateAccountMutation,
} from "@/hooks/queries/useAssets";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type AccountFormData,
  accountFormSchema,
} from "@/schemas/asset.schema";
import { sizeTokens } from "@/theme";
import type { Account } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AccountFormSheetProps {
  accounts: Account[];
  currentNetWorth: number;
}
// #endregion

// #region MAIN RENDER
export const AccountFormSheet = ({
  accounts,
  currentNetWorth,
}: AccountFormSheetProps) => {
  const { searchParams, close, replace } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingBalanceUpdate, setPendingBalanceUpdate] =
    useState<AccountFormData | null>(null);

  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.accountForm;
  const editId = searchParams.get(OVERLAY_PARAM.id);
  const editingAccount = editId
    ? accounts.find((acc) => acc.id === editId)
    : undefined;

  const createMutation = useCreateAccountMutation();
  const updateMutation = useUpdateAccountMutation();
  const deleteMutation = useDeleteAccountMutation();

  const form = useForm<AccountFormData>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      kind: "bank",
      name: "",
      shortCode: "BCA",
      subtitle: "",
      badgeColor: DEFAULT_BADGE_COLOR_BY_KIND.bank,
      balance: 0,
      includeInNetWorth: true,
    },
  });

  useEffect(() => {
    if (!isOpen) {
      setPendingBalanceUpdate(null);
      return;
    }
    if (editingAccount) {
      form.reset({
        kind: editingAccount.kind,
        name: editingAccount.name,
        shortCode: editingAccount.shortCode,
        subtitle: editingAccount.subtitle,
        badgeColor:
          editingAccount.badgeColor ??
          DEFAULT_BADGE_COLOR_BY_KIND[editingAccount.kind],
        balance: editingAccount.balance,
        includeInNetWorth: editingAccount.includeInNetWorth,
      });
    } else {
      form.reset({
        kind: "bank",
        name: "",
        shortCode: "BCA",
        subtitle: "",
        badgeColor: DEFAULT_BADGE_COLOR_BY_KIND.bank,
        balance: 0,
        includeInNetWorth: true,
      });
    }
  }, [editingAccount, form, isOpen]);

  const watchedKind = form.watch("kind");
  const watchedShortCode = form.watch("shortCode");
  const watchedBadgeColor =
    form.watch("badgeColor") ?? DEFAULT_BADGE_COLOR_BY_KIND[watchedKind];
  const watchedBalance = form.watch("balance") || 0;
  const watchedInclude = form.watch("includeInNetWorth");

  const previousImpact = editingAccount?.includeInNetWorth
    ? editingAccount.balance
    : 0;
  const nextImpact = watchedInclude ? watchedBalance : 0;
  const projectedNetWorth = currentNetWorth - previousImpact + nextImpact;

  const submitAccountUpdate = (values: AccountFormData) => {
    if (!editingAccount) return;
    updateMutation.mutate(
      { id: editingAccount.id, payload: values },
      {
        onSuccess: () => {
          setPendingBalanceUpdate(null);
          showSnackbar("Data akun berhasil diperbarui");
          close();
        },
        onError: (error) => {
          showSnackbar(
            error instanceof Error
              ? error.message
              : "Gagal memperbarui data akun",
            "error",
          );
        },
      },
    );
  };

  const handleRecordAsTransaction = () => {
    if (!editingAccount || !pendingBalanceUpdate) return;
    const delta =
      Math.round(pendingBalanceUpdate.balance) -
      Math.round(editingAccount.balance);

    const forwardToManualTransaction = () => {
      setPendingBalanceUpdate(null);
      replace({
        [OVERLAY_PARAM.modal]: null,
        [OVERLAY_PARAM.id]: null,
        [OVERLAY_PARAM.sheet]: GLOBAL_SHEET.quickInput,
        [OVERLAY_PARAM.mode]: QUICK_INPUT_MODE.manual,
        [OVERLAY_PARAM.type]: delta < 0 ? "expense" : "income",
        [OVERLAY_PARAM.amount]: String(Math.abs(delta)),
        [OVERLAY_PARAM.accountId]: editingAccount.id,
      });
    };

    const hasNonBalanceChanges =
      pendingBalanceUpdate.kind !== editingAccount.kind ||
      pendingBalanceUpdate.name.trim() !== editingAccount.name ||
      pendingBalanceUpdate.shortCode.trim().toUpperCase() !==
        editingAccount.shortCode ||
      pendingBalanceUpdate.subtitle.trim() !== editingAccount.subtitle ||
      (pendingBalanceUpdate.badgeColor ??
        DEFAULT_BADGE_COLOR_BY_KIND[pendingBalanceUpdate.kind]) !==
        (editingAccount.badgeColor ??
          DEFAULT_BADGE_COLOR_BY_KIND[editingAccount.kind]) ||
      pendingBalanceUpdate.includeInNetWorth !==
        editingAccount.includeInNetWorth;

    if (hasNonBalanceChanges) {
      updateMutation.mutate(
        {
          id: editingAccount.id,
          payload: {
            ...pendingBalanceUpdate,
            balance: editingAccount.balance,
          },
        },
        {
          onSuccess: () => {
            forwardToManualTransaction();
          },
          onError: (error) => {
            showSnackbar(
              error instanceof Error
                ? error.message
                : "Gagal memperbarui data akun",
              "error",
            );
          },
        },
      );
      return;
    }

    forwardToManualTransaction();
  };

  const handleSubmit = (values: AccountFormData) => {
    if (editingAccount) {
      if (Math.round(values.balance) !== Math.round(editingAccount.balance)) {
        setPendingBalanceUpdate(values);
        return;
      }
      submitAccountUpdate(values);
      return;
    }

    createMutation.mutate(values, {
      onSuccess: () => {
        showSnackbar("Akun aset baru berhasil ditambahkan");
        close();
      },
      onError: (error) => {
        showSnackbar(
          error instanceof Error
            ? error.message
            : "Gagal menambahkan akun baru",
          "error",
        );
      },
    });
  };

  const handleDelete = () => {
    if (!editingAccount) return;
    deleteMutation.mutate(editingAccount.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        showSnackbar("Akun berhasil dihapus");
        close();
      },
      onError: (error) => {
        setConfirmOpen(false);
        showSnackbar(
          error instanceof Error ? error.message : "Gagal menghapus akun",
          "error",
        );
      },
    });
  };

  return (
    <>
      <BottomSheet
        open={isOpen}
        title={editingAccount ? "Kelola Akun Aset" : "Tambah Akun & Saldo"}
        subtitle="Hubungkan bank, e-wallet, investasi, atau kas tunai"
        onClose={close}
        footer={
          editingAccount ? (
            <Box sx={styles.footerSplit}>
              <Button
                type="button"
                variant="outlined"
                color="error"
                size="large"
                onClick={() => setConfirmOpen(true)}
              >
                Hapus
              </Button>
              <Button
                type="submit"
                form="account-form"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                loading={createMutation.isPending || updateMutation.isPending}
              >
                Simpan Perubahan
              </Button>
            </Box>
          ) : (
            <Button
              type="submit"
              form="account-form"
              variant="contained"
              color="primary"
              size="large"
              fullWidth
              loading={createMutation.isPending || updateMutation.isPending}
            >
              Simpan Akun Baru
            </Button>
          )
        }
      >
        <FormProvider {...form}>
          <Box
            id="account-form"
            component="form"
            onSubmit={form.handleSubmit(handleSubmit)}
            sx={styles.form}
          >
            <Card sx={styles.sectionCard}>
              <Typography variant="overline" color="text.secondary">
                JENIS & NAMA AKUN
              </Typography>
              <FilterChipRow
                wrap
                options={ASSET_KIND_OPTIONS.map((o) => ({
                  value: o.key,
                  label: o.label,
                }))}
                value={watchedKind}
                onChange={(kind) => {
                  form.setValue("kind", kind);
                  if (
                    !editingAccount &&
                    !form.formState.dirtyFields.badgeColor
                  ) {
                    form.setValue(
                      "badgeColor",
                      DEFAULT_BADGE_COLOR_BY_KIND[kind],
                    );
                  }
                }}
              />

              <Box sx={styles.twoCol}>
                <FormTextField<AccountFormData>
                  name="name"
                  label="Nama Akun"
                  placeholder="Bank BCA · Tabungan"
                  size="small"
                  required
                />
                <FormTextField<AccountFormData>
                  name="shortCode"
                  label="Kode"
                  placeholder="BCA"
                  size="small"
                  required
                />
              </Box>
              <FormTextField<AccountFormData>
                name="subtitle"
                label="Keterangan"
                placeholder="Opsional, misal: Tabungan Keluarga"
                size="small"
              />

              <AccountBadgeColorPicker
                value={watchedBadgeColor}
                shortCode={watchedShortCode}
                onChange={(color) =>
                  form.setValue("badgeColor", color, { shouldDirty: true })
                }
              />
            </Card>

            <FormCurrencyCard<AccountFormData>
              name="balance"
              label={editingAccount ? "SALDO AKUN SAAT INI" : "SALDO AWAL AKUN"}
              labelVariant="overline"
              labelColor="primary.dark"
              tone="pinkTint"
              size="metric"
              rightSlot={
                <Typography variant="caption" color="primary.main">
                  {watchedInclude ? "Masuk aset total" : "Dikecualikan"}
                </Typography>
              }
              footer={
                <Typography variant="caption" color="text.secondary">
                  Estimasi total aset setelah simpan:{" "}
                  {formatRupiah(projectedNetWorth)}
                </Typography>
              }
            />

            <Card sx={styles.toggleCard}>
              <Box sx={styles.toggleMeta}>
                <Typography variant="body2Semibold">
                  Sertakan di Total Net Worth
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Tampil di ringkasan saldo & laporan aset
                </Typography>
              </Box>
              <Controller
                control={form.control}
                name="includeInNetWorth"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={(_, checked) => field.onChange(checked)}
                  />
                )}
              />
            </Card>
          </Box>
        </FormProvider>
      </BottomSheet>

      <BalanceChangeDialog
        open={Boolean(editingAccount && pendingBalanceUpdate)}
        accountName={editingAccount?.name ?? ""}
        previousBalance={editingAccount?.balance ?? 0}
        nextBalance={pendingBalanceUpdate?.balance ?? 0}
        submitting={updateMutation.isPending}
        onClose={() => setPendingBalanceUpdate(null)}
        onRecordAsTransaction={handleRecordAsTransaction}
        onSaveBalanceOnly={() => {
          if (pendingBalanceUpdate) {
            submitAccountUpdate(pendingBalanceUpdate);
          }
        }}
      />

      <DialogConfirm
        open={confirmOpen}
        title="Hapus Akun Aset?"
        description={`Akun "${editingAccount?.name ?? ""}" akan dihapus dari daftar aset keluarga.`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        confirmColor="error"
        submitting={deleteMutation.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  sectionCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr",
    gap: 2,
  },
  toggleCard: {
    p: 3,
    bgcolor: "grey.50",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  toggleMeta: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  footerSplit: {
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    gap: 2,
    minHeight: sizeTokens.touchTargetMin,
  },
});
// #endregion
