"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FormDatePickerField } from "@/components/molecules/FormDatePickerField";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { FormTextField } from "@/components/molecules/FormTextField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import {
  CATEGORY_GROUPS,
  CATEGORY_SELECT_OPTIONS,
} from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  INCOME_SOURCE_OPTIONS,
  TRANSACTION_TYPE_SELECT_OPTIONS,
} from "@/constants/transactions";
import { useUpdateTransaction } from "@/hooks/queries/useTransactionMutations";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type TransactionEditFormData,
  transactionEditSchema,
} from "@/schemas/transaction.schema";
import type { Transaction } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface EditTransactionSheetProps {
  transaction: Transaction;
}
// #endregion

// #region MAIN RENDER
export const EditTransactionSheet = ({
  transaction,
}: EditTransactionSheetProps) => {
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.editTransaction;
  const { data: accounts = [] } = useAccountsQuery();
  const updateMutation = useUpdateTransaction();

  const form = useForm<TransactionEditFormData>({
    resolver: zodResolver(transactionEditSchema),
    defaultValues: {
      title: transaction.title,
      amount: transaction.amount,
      type: transaction.type,
      categoryGroup: transaction.categoryGroup,
      subCategory: transaction.subCategory,
      accountId: transaction.accountId,
      occurredAt: transaction.occurredAt,
      note: transaction.note ?? "",
    },
  });

  const selectedType = form.watch("type");
  const selectedCategory = form.watch("categoryGroup");
  const rawSubCategories =
    selectedType === "income"
      ? [...INCOME_SOURCE_OPTIONS]
      : [...CATEGORY_GROUPS[selectedCategory].subCategories];
  const isInitialGroup =
    selectedType === transaction.type &&
    selectedCategory === transaction.categoryGroup;
  const subCategories =
    isInitialGroup && !rawSubCategories.includes(transaction.subCategory)
      ? [transaction.subCategory, ...rawSubCategories]
      : rawSubCategories;
  const subCategoryOptions = subCategories.map((sub) => ({
    label: sub,
    value: sub,
  }));

  useEffect(() => {
    const currentSub = form.getValues("subCategory");
    if (subCategories.length > 0 && !subCategories.includes(currentSub)) {
      form.setValue("subCategory", subCategories[0], { shouldDirty: true });
    }
  }, [subCategories, form]);

  useEffect(() => {
    form.reset({
      title: transaction.title,
      amount: transaction.amount,
      type: transaction.type,
      categoryGroup: transaction.categoryGroup,
      subCategory: transaction.subCategory,
      accountId: transaction.accountId,
      occurredAt: transaction.occurredAt,
      note: transaction.note ?? "",
    });
  }, [transaction, form]);

  const accountOptions = accounts.map((acc) => ({
    label: acc.name,
    value: acc.id,
  }));

  const typeOptions =
    transaction.type === "transfer"
      ? TRANSACTION_TYPE_SELECT_OPTIONS
      : TRANSACTION_TYPE_SELECT_OPTIONS.filter(
          (option) => option.value !== "transfer",
        );

  const isIncludedOpening = Boolean(transaction.isIncludedOpeningExpense);

  const handleSubmit = (values: TransactionEditFormData) => {
    updateMutation.mutate(
      { id: transaction.id, values },
      {
        onSuccess: () => {
          showSnackbar("Perubahan transaksi berhasil disimpan");
          close();
        },
        onError: (error) => {
          showSnackbar(
            error instanceof Error
              ? error.message
              : "Gagal menyimpan perubahan transaksi",
            "error",
          );
        },
      },
    );
  };

  return (
    <BottomSheet
      open={isOpen}
      title="Edit Transaksi"
      subtitle="Perbarui nominal, kategori, atau rekening"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="edit-transaction-form"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          loading={updateMutation.isPending}
        >
          Simpan Perubahan
        </Button>
      }
    >
      <FormProvider {...form}>
        <Box
          id="edit-transaction-form"
          component="form"
          onSubmit={form.handleSubmit(handleSubmit)}
          sx={styles.form}
        >
          <FormCurrencyCard<TransactionEditFormData>
            name="amount"
            label="Nominal Transaksi"
            tone="pinkOutline"
            size="metric"
            showEditIcon
          />
          <FormTextField<TransactionEditFormData>
            name="title"
            label="Nama Transaksi / Toko"
            size="small"
            required
          />
          <Box sx={styles.row}>
            <FormSelectField<TransactionEditFormData>
              name="type"
              label="Jenis"
              options={typeOptions}
              size="small"
              disabled={isIncludedOpening}
              required
            />
            <FormSelectField<TransactionEditFormData>
              name="categoryGroup"
              label="Kategori Group"
              options={CATEGORY_SELECT_OPTIONS}
              size="small"
              required
            />
          </Box>
          <Box sx={styles.row}>
            <FormSelectField<TransactionEditFormData>
              name="subCategory"
              label="Sub-Kategori"
              options={subCategoryOptions}
              size="small"
              required
            />
            <FormSelectField<TransactionEditFormData>
              name="accountId"
              label="Rekening"
              options={accountOptions}
              size="small"
              disabled={isIncludedOpening}
              required
            />
          </Box>
          <FormDatePickerField<TransactionEditFormData>
            name="occurredAt"
            label="Tanggal & Waktu"
            mode="datetime"
            size="small"
            required
          />
          <FormTextField<TransactionEditFormData>
            name="note"
            label="Catatan"
            placeholder="Catatan transaksi (opsional)"
            size="small"
            multiline
            minRows={2}
          />
        </Box>
      </FormProvider>
    </BottomSheet>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  row: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 2,
  },
});
// #endregion
