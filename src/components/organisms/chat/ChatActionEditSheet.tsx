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
import { useReviseChatAction } from "@/hooks/queries/useChatDraftActions";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import type {
  ChatAction,
  ChatActionUpdatePayload,
} from "@/schemas/chat.schema";
import {
  type TransactionEditFormData,
  transactionEditSchema,
} from "@/schemas/transaction.schema";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ChatActionEditSheetProps {
  actions: ChatAction[];
}
// #endregion

// #region MAIN RENDER
export function ChatActionEditSheet({ actions }: ChatActionEditSheetProps) {
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const isEditModal =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.editChatAction;
  const targetId = searchParams.get(OVERLAY_PARAM.id);
  const action = isEditModal
    ? actions.find(
        (item) =>
          item.id === targetId &&
          item.status === "pending" &&
          item.actionType !== "transaction.delete",
      )
    : undefined;
  const isOpen = Boolean(action);
  const { data: accounts = [] } = useAccountsQuery();
  const reviseMutation = useReviseChatAction();

  const preview = action?.preview;
  const form = useForm<TransactionEditFormData>({
    resolver: zodResolver(transactionEditSchema),
    defaultValues: {
      title: preview?.title ?? "",
      amount: preview?.amount ?? 0,
      type: preview?.transactionType ?? "expense",
      categoryGroup: preview?.categoryGroup ?? "operasional",
      subCategory: preview?.subCategory ?? "Lainnya",
      accountId: preview?.accountId ?? "",
      occurredAt: preview?.occurredAt ?? new Date().toISOString(),
      note: preview?.note ?? "",
    },
  });

  useEffect(() => {
    if (!action) return;
    form.reset({
      title: action.preview.title,
      amount: action.preview.amount,
      type: action.preview.transactionType,
      categoryGroup: action.preview.categoryGroup,
      subCategory: action.preview.subCategory,
      accountId: action.preview.accountId,
      occurredAt: action.preview.occurredAt,
      note: action.preview.note ?? "",
    });
  }, [action, form]);

  const selectedType = form.watch("type");
  const selectedCategory = form.watch("categoryGroup");
  const rawSubCategories =
    selectedType === "income"
      ? [...INCOME_SOURCE_OPTIONS]
      : [...CATEGORY_GROUPS[selectedCategory].subCategories];
  const subCategories =
    preview &&
    selectedType === preview.transactionType &&
    selectedCategory === preview.categoryGroup &&
    !rawSubCategories.includes(preview.subCategory)
      ? [preview.subCategory, ...rawSubCategories]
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

  const accountOptions = accounts.map((acc) => ({
    label: acc.name,
    value: acc.id,
  }));
  const typeOptions =
    preview?.transactionType === "transfer"
      ? TRANSACTION_TYPE_SELECT_OPTIONS
      : TRANSACTION_TYPE_SELECT_OPTIONS.filter(
          (option) => option.value !== "transfer",
        );
  const isIncludedOpening = Boolean(preview?.isIncludedOpeningExpense);

  const handleSubmit = (values: TransactionEditFormData) => {
    if (!action) return;
    const payload =
      action.actionType === "transaction.update"
        ? {
            transactionId: (action.payload as ChatActionUpdatePayload)
              .transactionId,
            ...values,
          }
        : {
            type:
              values.type === "income"
                ? ("income" as const)
                : ("expense" as const),
            amount: Math.round(values.amount),
            categoryGroup: values.categoryGroup,
            subCategory: values.subCategory,
            accountId: values.accountId,
            occurredAt: values.occurredAt,
            note: values.note?.trim() || values.title.trim() || undefined,
          };

    reviseMutation.mutate(
      {
        id: action.id,
        version: action.version,
        payload,
      },
      {
        onSuccess: () => {
          showSnackbar("Draf transaksi diperbarui");
          close();
        },
        onError: (error) => {
          showSnackbar(
            error instanceof Error
              ? error.message
              : "Gagal memperbarui draf transaksi",
            "error",
          );
        },
      },
    );
  };

  return (
    <BottomSheet
      open={isOpen}
      title={preview?.heading ?? "Ubah draf transaksi"}
      subtitle="Perbarui detail lalu tinjau ulang sebelum menyimpan"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="edit-chat-action-form"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          loading={reviseMutation.isPending}
        >
          Tinjau perubahan
        </Button>
      }
    >
      <FormProvider {...form}>
        <Box
          id="edit-chat-action-form"
          component="form"
          onSubmit={form.handleSubmit(handleSubmit)}
          sx={styles.form}
        >
          <FormCurrencyCard<TransactionEditFormData>
            name="amount"
            label="Nominal"
            tone="pinkOutline"
            size="metric"
            showEditIcon
          />
          {action?.actionType === "transaction.update" && (
            <FormTextField<TransactionEditFormData>
              name="title"
              label="Nama Transaksi / Catatan"
              size="small"
              required
            />
          )}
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
              label="Kategori"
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
}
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
