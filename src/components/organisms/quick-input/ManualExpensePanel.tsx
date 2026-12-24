"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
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
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import { useCreateManualTransaction } from "@/hooks/queries/useTransactionMutations";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type QuickManualExpenseFormData,
  quickManualExpenseSchema,
} from "@/schemas/transaction.schema";
import type { Account, CategoryGroupKey } from "@/types/domain";
import { formatIsoTimestampWib, getReferenceNow } from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ManualExpensePanelProps {
  accounts: readonly Account[];
  initialAmount?: number;
  initialAccountId?: string;
}
// #endregion

// #region MAIN RENDER
export const ManualExpensePanel = ({
  accounts,
  initialAmount,
  initialAccountId,
}: ManualExpensePanelProps) => {
  const { mode } = useAppWorkspace();
  const { close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const createMutation = useCreateManualTransaction();

  const isMock = canUseMock(mode);
  const resolvedInitialAccountId =
    initialAccountId && accounts.some((acc) => acc.id === initialAccountId)
      ? initialAccountId
      : (accounts[0]?.id ?? "");

  const form = useForm<QuickManualExpenseFormData>({
    resolver: zodResolver(quickManualExpenseSchema),
    defaultValues: {
      amount: initialAmount ?? (isMock ? 250_000 : 0),
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: resolvedInitialAccountId,
      note: isMock && initialAmount === undefined ? "Makan malam keluarga" : "",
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

  const selectedGroup = form.watch("categoryGroup");
  const selectedSub = form.watch("subCategory");
  const selectedAccId = form.watch("accountId");
  const watchedAmount = form.watch("amount") || 0;

  const selectedAccount = accounts.find((acc) => acc.id === selectedAccId);
  const insufficientBalance =
    Boolean(selectedAccount) && watchedAmount > (selectedAccount?.balance ?? 0);

  const handleSelectGroup = (key: CategoryGroupKey) => {
    form.setValue("categoryGroup", key, { shouldValidate: true });
    form.setValue("subCategory", CATEGORY_GROUPS[key].subCategories[0], {
      shouldValidate: true,
    });
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync({
        type: "expense",
        amount: values.amount,
        categoryGroup: values.categoryGroup,
        subCategory: values.subCategory,
        accountId: values.accountId,
        occurredAt: values.occurredAt,
        note: values.note,
      });
      showSnackbar(
        `Pengeluaran ${formatRupiah(values.amount, { compact: true })} tercatat`,
        "success",
      );
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal menyimpan transaksi",
        "error",
      );
    }
  });

  return (
    <FormProvider {...form}>
      <Box
        id="manual-expense-form"
        component="form"
        onSubmit={handleSubmit}
        sx={styles.form}
      >
        <FormCurrencyCard<QuickManualExpenseFormData>
          name="amount"
          label="Nominal Transaksi"
          tone="pinkOutline"
          size="hero"
          showEditIcon
          autoFocus
        />

        <Box sx={styles.sectionBlock}>
          <Typography variant="labelSemibold">Kategori Group</Typography>
          <Box sx={styles.groupGrid}>
            {CATEGORY_GROUP_KEYS.map((key) => {
              const selected = selectedGroup === key;
              return (
                <ChoiceChip
                  key={key}
                  selected={selected}
                  tone="pink"
                  shape="rounded"
                  density="grid"
                  onClick={() => handleSelectGroup(key)}
                  label={CATEGORY_GROUPS[key].label}
                />
              );
            })}
          </Box>
        </Box>

        <Box sx={styles.sectionBlock}>
          <Typography variant="labelSemibold">
            Sub-Kategori ({CATEGORY_GROUPS[selectedGroup].label})
          </Typography>
          <Box sx={styles.chipWrapRow}>
            {CATEGORY_GROUPS[selectedGroup].subCategories.map((sub) => {
              const selected = selectedSub === sub;
              return (
                <ChoiceChip
                  key={sub}
                  selected={selected}
                  tone="pink"
                  onClick={() =>
                    form.setValue("subCategory", sub, { shouldValidate: true })
                  }
                  label={sub}
                />
              );
            })}
          </Box>
        </Box>

        <Box sx={styles.sectionBlock}>
          <Typography variant="labelSemibold">
            Sumber Dana / Rekening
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
          <FormInlineTextRow<QuickManualExpenseFormData>
            name="note"
            label="Catatan"
            placeholder="Makan malam keluarga"
            showEditIcon
            multiline
          />
          <Divider />
          <FormInlineDateRow<QuickManualExpenseFormData>
            name="occurredAt"
            label="Tanggal"
            mode="date"
            valueColor="primary.main"
          />
        </Card>

        {insufficientBalance && (
          <Alert severity="error">
            Saldo {selectedAccount?.name} (
            {formatRupiah(selectedAccount?.balance ?? 0, { compact: true })})
            tidak mencukupi.
          </Alert>
        )}

        <BottomSheetFooter>
          <Button
            type="submit"
            form="manual-expense-form"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={createMutation.isPending || insufficientBalance}
          >
            Simpan Transaksi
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
  groupGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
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
});
// #endregion
