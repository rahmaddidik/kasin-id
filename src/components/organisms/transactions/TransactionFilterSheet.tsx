"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  INPUT_SOURCE_SELECT_OPTIONS,
  TRANSACTION_TYPE_SELECT_OPTIONS,
} from "@/constants/transactions";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import {
  type TransactionFilterFormData,
  transactionFilterSchema,
} from "@/schemas/transaction.schema";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface TransactionFilterSheetProps {
  currentFilter: TransactionFilterFormData;
  onApply: (values: TransactionFilterFormData) => void;
  onReset: () => void;
}
// #endregion

// #region MAIN RENDER
const TYPE_OPTIONS = [
  { label: "Semua Jenis", value: "all" },
  ...TRANSACTION_TYPE_SELECT_OPTIONS,
] as const;

const SOURCE_OPTIONS = [
  { label: "Semua Metode Catat", value: "all" },
  ...INPUT_SOURCE_SELECT_OPTIONS,
] as const;

export const TransactionFilterSheet = ({
  currentFilter,
  onApply,
  onReset,
}: TransactionFilterSheetProps) => {
  const { searchParams, close } = useOverlayRoute();
  const isOpen = searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.filter;
  const { data: accounts = [] } = useAccountsQuery();

  const form = useForm<TransactionFilterFormData>({
    resolver: zodResolver(transactionFilterSchema),
    defaultValues: currentFilter,
  });

  useEffect(() => {
    form.reset(currentFilter);
  }, [currentFilter, form]);

  const accountOptions = [
    { label: "Semua Rekening & Dompet", value: "all" },
    ...accounts.map((acc) => ({ label: acc.name, value: acc.id })),
  ];

  const handleApply = (values: TransactionFilterFormData) => {
    onApply(values);
    close();
  };

  const handleReset = () => {
    onReset();
    close();
  };

  return (
    <BottomSheet
      open={isOpen}
      title="Filter Riwayat"
      subtitle="Saring transaksi berdasarkan jenis, rekening, dan sumber"
      onClose={close}
      footer={
        <Box sx={styles.actions}>
          <Button
            type="button"
            variant="outlined"
            color="primary"
            size="large"
            onClick={handleReset}
          >
            Reset
          </Button>
          <Button
            type="submit"
            form="transaction-filter-form"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
          >
            Terapkan Filter
          </Button>
        </Box>
      }
    >
      <FormProvider {...form}>
        <Box
          id="transaction-filter-form"
          component="form"
          onSubmit={form.handleSubmit(handleApply)}
          sx={styles.form}
        >
          <FormSelectField<TransactionFilterFormData>
            name="type"
            label="Jenis Transaksi"
            options={TYPE_OPTIONS}
          />
          <FormSelectField<TransactionFilterFormData>
            name="accountId"
            label="Rekening / Dompet"
            options={accountOptions}
          />
          <FormSelectField<TransactionFilterFormData>
            name="source"
            label="Sumber Pencatatan"
            options={SOURCE_OPTIONS}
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
  actions: {
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    gap: 2,
  },
});
// #endregion
