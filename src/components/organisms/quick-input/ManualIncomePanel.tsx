"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { AccountChipGrid } from "@/components/molecules/AccountChipGrid";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import {
  FormInlineDateRow,
  FormInlineTextRow,
} from "@/components/molecules/FormInlineRow";
import { BottomSheetFooter } from "@/components/organisms/BottomSheet";
import { INCOME_SOURCE_OPTIONS } from "@/constants/transactions";
import { useCreateManualTransaction } from "@/hooks/queries/useTransactionMutations";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type QuickManualIncomeFormData,
  quickManualIncomeSchema,
} from "@/schemas/transaction.schema";
import { radiusTokens } from "@/theme";
import type { Account } from "@/types/domain";
import { formatIsoTimestampWib, getReferenceNow } from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ManualIncomePanelProps {
  accounts: readonly Account[];
  initialAmount?: number;
  initialAccountId?: string;
}
// #endregion

// #region MAIN RENDER
export const ManualIncomePanel = ({
  accounts,
  initialAmount,
  initialAccountId,
}: ManualIncomePanelProps) => {
  const { mode } = useAppWorkspace();
  const { close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const createMutation = useCreateManualTransaction();

  const isMock = canUseMock(mode);
  const resolvedInitialAccountId =
    initialAccountId && accounts.some((acc) => acc.id === initialAccountId)
      ? initialAccountId
      : (accounts[0]?.id ?? "");

  const form = useForm<QuickManualIncomeFormData>({
    resolver: zodResolver(quickManualIncomeSchema),
    defaultValues: {
      amount: initialAmount ?? (isMock ? 3_500_000 : 0),
      subCategory: INCOME_SOURCE_OPTIONS[0],
      accountId: resolvedInitialAccountId,
      note:
        isMock && initialAmount === undefined ? "Bonus desain sprint Q4" : "",
      occurredAt: formatIsoTimestampWib(
        isMock ? getReferenceNow() : new Date(),
      ),
    },
  });

  useEffect(() => {
    if (initialAmount !== undefined) {
      form.setValue("amount", initialAmount, { shouldValidate: true });
    }
  }, [form, initialAmount]);

  useEffect(() => {
    if (
      initialAccountId &&
      accounts.some((acc) => acc.id === initialAccountId)
    ) {
      form.setValue("accountId", initialAccountId, { shouldValidate: true });
      return;
    }
    if (!form.getValues("accountId") && resolvedInitialAccountId) {
      form.setValue("accountId", resolvedInitialAccountId);
    }
  }, [accounts, form, initialAccountId, resolvedInitialAccountId]);

  const selectedSource = form.watch("subCategory");
  const selectedAccId = form.watch("accountId");

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync({
        type: "income",
        amount: values.amount,
        categoryGroup: "saving",
        subCategory: values.subCategory,
        accountId: values.accountId,
        occurredAt: values.occurredAt,
        note: values.note,
      });
      showSnackbar(
        `Pemasukan +${formatRupiah(values.amount, { compact: true })} tercatat`,
        "success",
      );
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal menyimpan pemasukan",
        "error",
      );
    }
  });

  return (
    <FormProvider {...form}>
      <Box
        id="manual-income-form"
        component="form"
        onSubmit={handleSubmit}
        sx={styles.form}
      >
        <FormCurrencyCard<QuickManualIncomeFormData>
          name="amount"
          label="Nominal Pemasukan"
          tone="greenOutline"
          size="hero"
          showEditIcon
          autoFocus
        />

        <Box sx={styles.sectionBlock}>
          <Typography variant="labelSemibold">Sumber Pemasukan</Typography>
          <Box sx={styles.chipWrapRow}>
            {INCOME_SOURCE_OPTIONS.map((sourceName) => {
              const selected = selectedSource === sourceName;
              return (
                <ChoiceChip
                  key={sourceName}
                  selected={selected}
                  tone="success"
                  onClick={() =>
                    form.setValue("subCategory", sourceName, {
                      shouldValidate: true,
                    })
                  }
                  label={sourceName}
                />
              );
            })}
          </Box>
        </Box>

        <Box sx={styles.sectionBlock}>
          <Typography variant="labelSemibold">
            Masuk ke Rekening / Dompet
          </Typography>
          <AccountChipGrid
            accounts={accounts}
            selectedId={selectedAccId}
            onSelect={(id) =>
              form.setValue("accountId", id, { shouldValidate: true })
            }
          />
        </Box>

        <Card sx={styles.metaCard}>
          <FormInlineTextRow<QuickManualIncomeFormData>
            name="note"
            label="Catatan"
            placeholder="Bonus desain sprint Q4"
            showEditIcon
            multiline
          />
          <Divider />
          <FormInlineDateRow<QuickManualIncomeFormData>
            name="occurredAt"
            label="Tanggal"
            mode="date"
            valueColor="primary.main"
          />
        </Card>

        <Box sx={styles.incomeBanner}>
          <Typography variant="caption" color="success.main">
            Otomatis menambah Cashflow Masuk &amp; saldo akun tujuan.
          </Typography>
        </Box>

        <BottomSheetFooter>
          <Button
            type="submit"
            form="manual-income-form"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={createMutation.isPending}
          >
            Simpan Pemasukan
          </Button>
        </BottomSheetFooter>
      </Box>
    </FormProvider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  chipWrapRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
  metaCard: {
    py: 2.5,
    px: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  incomeBanner: {
    p: 3,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "success.light",
    border: 1,
    borderColor: "success.main",
  },
});
// #endregion
