"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { ArrowDown, ChevronDown } from "lucide-react";
import { useEffect, useId } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AmountPresetChips } from "@/components/molecules/AmountPresetChips";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import {
  FormInlineDateRow,
  FormInlineTextRow,
} from "@/components/molecules/FormInlineRow";
import { TransferAccountPicker } from "@/components/organisms/assets/TransferAccountPicker";
import { BottomSheetFooter } from "@/components/organisms/BottomSheet";
import { TRANSFER_PRESET_AMOUNTS } from "@/constants/assets";
import { useTransferAssetMutation } from "@/hooks/queries/useAssets";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type TransferAssetWithDateFormData,
  transferAssetWithDateSchema,
} from "@/schemas/asset.schema";
import { radiusTokens } from "@/theme";
import type { Account } from "@/types/domain";
import { formatIsoTimestampWib, getReferenceNow } from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { resolveTransferAccountDefaults } from "@/utils/transferDefaults";
// #endregion

// #region INTERFACE
export type TransferStep = "form" | "pick-source" | "pick-target";

export interface TransferAssetFormProps {
  accounts: Account[];
  step: TransferStep;
  onStepChange: (step: TransferStep) => void;
  variant?: "sheet" | "quick-input";
  autoFocusAmount?: boolean;
  showDateField?: boolean;
  showPresets?: boolean;
  defaultAmount?: number;
  defaultNote?: string;
  initialAmount?: number;
  initialFromAccountId?: string;
  initialToAccountId?: string;
  submitLabel: string;
  resetKey?: boolean;
  onSuccess?: () => void;
}
// #endregion

// #region MAIN RENDER
export const TransferAssetForm = ({
  accounts,
  step,
  onStepChange,
  variant = "sheet",
  autoFocusAmount = false,
  showDateField = false,
  showPresets = false,
  defaultAmount = 2_000_000,
  defaultNote = "Top up investasi reksa dana",
  initialAmount,
  initialFromAccountId,
  initialToAccountId,
  submitLabel,
  resetKey,
  onSuccess,
}: TransferAssetFormProps) => {
  const { mode } = useAppWorkspace();
  const { showSnackbar } = useSnackbar();
  const formId = useId();
  const transferMutation = useTransferAssetMutation();

  const isMock = canUseMock(mode);
  const resolvedDefaultAmount = initialAmount ?? (isMock ? defaultAmount : 0);
  const resolvedDefaultNote =
    isMock && initialAmount === undefined ? defaultNote : "";
  const defaultOccurredAt = formatIsoTimestampWib(
    isMock ? getReferenceNow() : new Date(),
  );

  const { defaultFrom, defaultTo, hasInitialAccount } =
    resolveTransferAccountDefaults(
      accounts,
      initialFromAccountId,
      initialToAccountId,
    );

  const form = useForm<TransferAssetWithDateFormData>({
    resolver: zodResolver(transferAssetWithDateSchema),
    defaultValues: {
      fromAccountId: defaultFrom,
      toAccountId: defaultTo,
      amount: resolvedDefaultAmount,
      note: resolvedDefaultNote,
      occurredAt: defaultOccurredAt,
    },
  });

  useEffect(() => {
    if (initialAmount !== undefined) {
      form.setValue("amount", initialAmount, { shouldValidate: true });
    }
    if (
      defaultFrom &&
      (hasInitialAccount || !form.getValues("fromAccountId"))
    ) {
      form.setValue("fromAccountId", defaultFrom);
    }
    if (defaultTo && (hasInitialAccount || !form.getValues("toAccountId"))) {
      form.setValue("toAccountId", defaultTo);
    }
  }, [defaultFrom, defaultTo, form, hasInitialAccount, initialAmount]);

  useEffect(() => {
    if (resetKey) {
      onStepChange("form");
      form.reset({
        fromAccountId: defaultFrom,
        toAccountId: defaultTo,
        amount: resolvedDefaultAmount,
        note: resolvedDefaultNote,
        occurredAt: formatIsoTimestampWib(
          isMock ? getReferenceNow() : new Date(),
        ),
      });
    }
  }, [
    resetKey,
    defaultFrom,
    defaultTo,
    resolvedDefaultAmount,
    resolvedDefaultNote,
    isMock,
    form,
    onStepChange,
  ]);

  const fromId = form.watch("fromAccountId");
  const toId = form.watch("toAccountId");
  const watchedAmount = form.watch("amount") || 0;

  const fromAccount = accounts.find((acc) => acc.id === fromId);
  const toAccount = accounts.find((acc) => acc.id === toId);

  const handlePickAccount = (accountId: string) => {
    if (step === "pick-source") {
      if (accountId === toId) {
        form.setValue("toAccountId", fromId);
      }
      form.setValue("fromAccountId", accountId);
    } else if (step === "pick-target") {
      if (accountId === fromId) {
        form.setValue("fromAccountId", toId);
      }
      form.setValue("toAccountId", accountId);
    }
    onStepChange("form");
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await transferMutation.mutateAsync({
        fromAccountId: values.fromAccountId,
        toAccountId: values.toAccountId,
        amount: values.amount,
        occurredAt: showDateField ? values.occurredAt : undefined,
        note: values.note,
      });
      showSnackbar(
        variant === "quick-input"
          ? `Transfer ${formatRupiah(values.amount, { compact: true })} berhasil`
          : "Transfer antar aset berhasil dicatat",
        "success",
      );
      onSuccess?.();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Transfer aset gagal",
        "error",
      );
    }
  });

  if (step !== "form") {
    return (
      <TransferAccountPicker
        mode={step}
        accounts={accounts}
        selectedAccountId={step === "pick-source" ? fromId : toId}
        onSelectAccount={handlePickAccount}
        onConfirm={() => onStepChange("form")}
      />
    );
  }

  const notEnoughAccounts = accounts.length < 2;
  const sameAccount = Boolean(fromId) && fromId === toId;
  const insufficientBalance =
    Boolean(fromAccount) && watchedAmount > (fromAccount?.balance ?? 0);

  const renderAccountCard = (role: "source" | "target") => {
    const isSource = role === "source";
    const acc = isSource ? fromAccount : toAccount;
    const toneColor = isSource ? "info.main" : "success.main";
    const amountLabel = isSource
      ? formatRupiah(acc?.balance ?? 0)
      : variant === "quick-input"
        ? `+${formatRupiah(watchedAmount)}`
        : formatRupiah((acc?.balance ?? 0) + watchedAmount, { compact: true });

    return (
      <Card sx={isSource ? styles.sourceCard : styles.targetCard}>
        <Button
          type="button"
          onClick={() => onStepChange(isSource ? "pick-source" : "pick-target")}
          variant="content"
          fullWidth
        >
          <Box
            sx={[
              styles.codeBadge,
              isSource ? styles.blueText : styles.greenText,
            ]}
          >
            <Typography variant="labelSemibold" color="inherit">
              {acc?.shortCode ?? "AC"}
            </Typography>
          </Box>
          <Box sx={styles.accMeta}>
            <Typography variant="overline" color={toneColor}>
              {isSource ? "DARI REKENING" : "KE REKENING TUJUAN"}
            </Typography>
            <Typography variant="body2Semibold">
              {acc?.name ?? "Pilih Rekening"}
            </Typography>
          </Box>
          <Box sx={styles.accRight}>
            <Typography
              variant="body2Semibold"
              color={isSource ? "text.primary" : "success.main"}
            >
              {amountLabel}
            </Typography>
            <Box
              sx={[
                styles.changeLink,
                isSource ? styles.blueText : styles.greenText,
              ]}
            >
              <Typography variant="caption" color="inherit">
                {isSource ? "Ubah sumber" : "Ubah tujuan"}
              </Typography>
              <ChevronDown size={12} />
            </Box>
          </Box>
        </Button>
      </Card>
    );
  };

  return (
    <FormProvider {...form}>
      <Box
        id={formId}
        component="form"
        onSubmit={handleSubmit}
        sx={styles.root}
      >
        {variant === "quick-input" && (
          <>
            <FormCurrencyCard<TransferAssetWithDateFormData>
              name="amount"
              label="Nominal Transfer"
              tone="blueOutline"
              size="hero"
              showEditIcon
              autoFocus={autoFocusAmount}
            />
            <Typography variant="labelSemibold">
              Pemindahan Antar Aset / Rekening
            </Typography>
          </>
        )}

        {renderAccountCard("source")}

        <Box sx={styles.directionRow}>
          <StatusPill
            label="Pindahkan Ke"
            tone="brand"
            size="sm"
            icon={<ArrowDown size={14} />}
          />
        </Box>

        {renderAccountCard("target")}

        {variant === "sheet" && (
          <FormCurrencyCard<TransferAssetWithDateFormData>
            name="amount"
            label="NOMINAL TRANSFER"
            labelVariant="overline"
            labelColor="primary.dark"
            tone="pinkTint"
            size="metric"
            rightSlot={
              <Typography variant="caption" color="success.main">
                Gratis Biaya Admin
              </Typography>
            }
            footer={
              showPresets ? (
                <AmountPresetChips
                  options={TRANSFER_PRESET_AMOUNTS}
                  activeAmount={watchedAmount}
                  onSelect={(amount) =>
                    form.setValue("amount", amount, { shouldValidate: true })
                  }
                />
              ) : undefined
            }
          />
        )}

        <Card sx={styles.metaCard}>
          <Box sx={styles.metaRow}>
            <Typography variant="caption" color="text.secondary">
              Metode &amp; Biaya Admin
            </Typography>
            <Typography variant="labelSemibold" color="success.main">
              BI-FAST · Rp 0 (Gratis)
            </Typography>
          </Box>
          <Divider />
          <FormInlineTextRow<TransferAssetWithDateFormData>
            name="note"
            label={variant === "quick-input" ? "Catatan" : "Catatan Mutasi"}
            placeholder={defaultNote}
            showEditIcon
            multiline
          />
          {showDateField && (
            <>
              <Divider />
              <FormInlineDateRow<TransferAssetWithDateFormData>
                name="occurredAt"
                label="Tanggal"
                mode="date"
                valueColor="primary.main"
              />
            </>
          )}
        </Card>

        {notEnoughAccounts && (
          <Alert severity="info">
            Tambahkan minimal 2 akun aset untuk melakukan transfer antar aset.
          </Alert>
        )}

        {sameAccount && !notEnoughAccounts && (
          <Alert severity="error">
            Rekening sumber dan tujuan harus berbeda.
          </Alert>
        )}

        {insufficientBalance && (
          <Alert severity="error">
            Saldo {fromAccount?.name} tidak mencukupi.
          </Alert>
        )}

        {variant === "quick-input" && (
          <Box sx={styles.infoBanner}>
            <Typography variant="caption" color="info.main">
              Mutasi internal antar aset — tidak mengurangi cashflow.
            </Typography>
          </Box>
        )}

        <BottomSheetFooter>
          <Button
            type="submit"
            form={formId}
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            loading={transferMutation.isPending}
            disabled={notEnoughAccounts || sameAccount || insufficientBalance}
          >
            {submitLabel}
          </Button>
        </BottomSheetFooter>
      </Box>
    </FormProvider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  sourceCard: {
    bgcolor: "category.operasional.bg",
    borderColor: "category.operasional.border",
  },
  targetCard: {
    bgcolor: "category.saving.bg",
    borderColor: "category.saving.border",
  },
  codeBadge: {
    width: 38,
    height: 38,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "background.paper",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  blueText: {
    color: "info.main",
  },
  greenText: {
    color: "success.main",
  },
  accMeta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  accRight: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 0.25,
  },
  changeLink: {
    display: "flex",
    alignItems: "center",
    gap: 0.5,
  },
  directionRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  metaCard: {
    py: 2.5,
    px: 3.5,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  metaRow: {
    minHeight: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  infoBanner: {
    p: 2.5,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "info.light",
    border: 1,
    borderColor: "category.operasional.border",
  },
});
// #endregion
