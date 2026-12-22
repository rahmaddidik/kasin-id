"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import { ChevronDown, Sparkles, Trash2 } from "lucide-react";
import { useRef } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FormTileDateField } from "@/components/molecules/FormDatePickerField";
import { FormTileSelectField } from "@/components/molecules/TileSelectField";
import {
  CATEGORY_GROUPS,
  CATEGORY_SELECT_OPTIONS,
} from "@/constants/categories";
import {
  INCOME_SOURCE_OPTIONS,
  INPUT_SOURCE_LABEL,
} from "@/constants/transactions";
import type { AiReviewFormData } from "@/schemas/ai.schema";
import { radiusTokens } from "@/theme";
import type {
  Account,
  CategoryGroupKey,
  TransactionType,
} from "@/types/domain";
import { resolveQuickDate } from "@/utils/cashflow";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AiDraftEditorCardProps {
  index: number;
  accounts: readonly Account[];
  onRemove: (index: number) => void;
}

interface PillChevronProps {
  className?: string;
}
// #endregion

// #region MAIN RENDER
const PillChevron = ({ className }: PillChevronProps) => (
  <ChevronDown className={className} size={13} />
);

export const AiDraftEditorCard = ({
  index,
  accounts,
  onRemove,
}: AiDraftEditorCardProps) => {
  const noteInputRef = useRef<HTMLInputElement>(null);
  const { control, setValue } = useFormContext<AiReviewFormData>();
  const draft = useWatch({ control, name: `drafts.${index}` });

  if (!draft) return null;

  const subCategoryOptions = (
    draft.type === "income"
      ? INCOME_SOURCE_OPTIONS
      : draft.type === "transfer" && draft.categoryGroup === "operasional"
        ? ["Transfer Aset"]
        : CATEGORY_GROUPS[draft.categoryGroup].subCategories
  ).map((sub) => ({
    label: sub,
    value: sub,
  }));

  const accountOptions = [
    { label: "Pilih rekening", value: "" },
    ...accounts.map((acc) => ({ label: acc.name, value: acc.id })),
  ];

  const targetAccountOptions = accountOptions.filter(
    (option) => option.value !== draft.accountId || option.value === "",
  );

  return (
    <Card sx={styles.activeCard}>
      <Box sx={styles.activeTopRow}>
        <Box sx={styles.sourceBadge}>
          <Sparkles size={13} />
          <Typography variant="caption" color="inherit">
            {INPUT_SOURCE_LABEL[draft.source]} · Keyakinan AI {draft.confidence}
            %
          </Typography>
        </Box>

        <Box sx={styles.topControls}>
          <Controller
            control={control}
            name={`drafts.${index}.type`}
            render={({ field }) => (
              <Select
                variant="standard"
                disableUnderline
                value={field.value}
                IconComponent={PillChevron}
                onChange={(event) => {
                  const nextType = event.target.value as TransactionType;
                  const nextGroup: CategoryGroupKey =
                    nextType === "expense"
                      ? draft.categoryGroup
                      : nextType === "transfer"
                        ? "operasional"
                        : "saving";
                  const nextSub =
                    nextType === "income"
                      ? INCOME_SOURCE_OPTIONS[0]
                      : nextType === "transfer"
                        ? "Transfer Aset"
                        : CATEGORY_GROUPS[nextGroup].subCategories[0];
                  field.onChange(nextType);
                  setValue(`drafts.${index}.categoryGroup`, nextGroup, {
                    shouldValidate: true,
                  });
                  setValue(`drafts.${index}.subCategory`, nextSub, {
                    shouldValidate: true,
                  });
                  setValue(
                    `drafts.${index}.targetAccountId`,
                    nextType === "transfer" ? "" : undefined,
                    { shouldValidate: true },
                  );
                }}
                sx={[
                  styles.typePillSelect,
                  draft.type === "income"
                    ? styles.typePillIncome
                    : draft.type === "transfer"
                      ? styles.typePillTransfer
                      : styles.typePillExpense,
                ]}
              >
                <MenuItem value="expense">Pengeluaran</MenuItem>
                <MenuItem value="income">Pemasukan</MenuItem>
                <MenuItem value="transfer">Transfer</MenuItem>
              </Select>
            )}
          />

          <IconButton
            type="button"
            aria-label="Hapus item"
            size="small"
            color="error"
            onClick={() => onRemove(index)}
            sx={styles.trashBtn}
          >
            <Trash2 size={15} />
          </IconButton>
        </Box>
      </Box>

      <FormCurrencyCard<AiReviewFormData>
        name={`drafts.${index}.amount`}
        label="Nominal (ketuk untuk ubah)"
        tone="neutral"
        size="hero"
        showEditIcon
      />

      <Box sx={styles.twoColGrid}>
        <FormTileSelectField<AiReviewFormData>
          name={`drafts.${index}.categoryGroup`}
          label="Kategori Group"
          tone="blue"
          disabled={draft.type === "income"}
          options={
            draft.type === "transfer"
              ? CATEGORY_SELECT_OPTIONS.filter(
                  (option) =>
                    option.value === "operasional" || option.value === "saving",
                )
              : CATEGORY_SELECT_OPTIONS
          }
          onValueChange={(value) => {
            const nextGroup = value as CategoryGroupKey;
            setValue(
              `drafts.${index}.subCategory`,
              draft.type === "transfer" && nextGroup === "operasional"
                ? "Transfer Aset"
                : CATEGORY_GROUPS[nextGroup].subCategories[0],
              { shouldValidate: true },
            );
          }}
        />

        <FormTileSelectField<AiReviewFormData>
          name={`drafts.${index}.subCategory`}
          label={draft.type === "income" ? "Sumber Pemasukan" : "Sub-Kategori"}
          tone="neutral"
          options={subCategoryOptions}
        />

        <FormTileSelectField<AiReviewFormData>
          name={`drafts.${index}.accountId`}
          label={
            draft.type === "income" ? "Masuk ke Rekening" : "Sumber Rekening"
          }
          tone="amber"
          options={accountOptions}
          onValueChange={(value) => {
            if (draft.targetAccountId === value)
              setValue(`drafts.${index}.targetAccountId`, "", {
                shouldValidate: true,
              });
          }}
        />

        <FormTileDateField<AiReviewFormData>
          name={`drafts.${index}.occurredAt`}
          label="Tanggal & Waktu"
          mode="datetime"
          tone="neutral"
          onValueChange={(occurredAt) => {
            if (!occurredAt) return;
            const matched = resolveQuickDate(occurredAt);
            setValue(`drafts.${index}.displayDate`, matched.displayDate, {
              shouldValidate: true,
            });
            setValue(`drafts.${index}.displayTime`, matched.displayTime, {
              shouldValidate: true,
            });
          }}
        />
      </Box>

      {draft.type === "transfer" && (
        <FormTileSelectField<AiReviewFormData>
          name={`drafts.${index}.targetAccountId`}
          label="Tujuan Transfer"
          tone="neutral"
          options={targetAccountOptions}
        />
      )}

      <Controller
        control={control}
        name={`drafts.${index}.title`}
        render={({ field, fieldState }) => (
          <Box sx={styles.noteGroup}>
            <Box sx={styles.noteRow}>
              <Typography
                variant="labelMedium"
                color="text.secondary"
                sx={styles.notePrefix}
              >
                Judul:
              </Typography>
              <InputBase
                inputRef={noteInputRef}
                fullWidth
                value={field.value}
                placeholder="Judul atau nama merchant"
                onChange={(event) => {
                  const nextVal = event.target.value;
                  field.onChange(nextVal);
                  setValue(`drafts.${index}.merchant`, nextVal, {
                    shouldValidate: true,
                  });
                }}
                sx={styles.noteInput}
              />
              <Button
                type="button"
                onClick={() => noteInputRef.current?.focus()}
                variant="inline"
              >
                Ubah
              </Button>
            </Box>
            {fieldState.error?.message && (
              <Typography variant="caption" color="error.main">
                {fieldState.error.message}
              </Typography>
            )}
          </Box>
        )}
      />

      {draft.items && draft.items.length > 0 && (
        <Box sx={styles.receiptItemsBox}>
          <Typography variant="caption" color="text.secondary">
            Rincian Item Struk ({draft.items.length}):
          </Typography>
          {draft.items.map((item, index) => (
            <Box
              key={`${item.name}-${item.qtyLabel}-${index}`}
              sx={styles.receiptItemRow}
            >
              <Typography variant="caption" color="text.primary">
                {item.name} · {item.qtyLabel}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatRupiah(item.amount)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  activeCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
    border: 1.5,
    borderColor: "brand.babyPink",
  },
  activeTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    flexWrap: "wrap",
  },
  sourceBadge: {
    px: 2,
    py: 1,
    borderRadius: `${radiusTokens.pill}px`,
    background: (theme) =>
      `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.brand.aiPurple})`,
    color: "primary.contrastText",
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
  topControls: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  typePillSelect: {
    borderRadius: `${radiusTokens.sm}px`,
    px: 2,
    py: 0.75,
    typography: "labelSemibold",
    "& .MuiSelect-select": {
      padding: 0,
      paddingRight: "18px !important",
      minHeight: "unset",
      backgroundColor: "transparent !important",
    },
    "& .MuiSelect-icon": {
      right: 4,
      color: "inherit",
    },
  },
  typePillExpense: {
    bgcolor: "brand.pinkTint",
    color: "error.main",
  },
  typePillIncome: {
    bgcolor: "success.light",
    color: "success.main",
  },
  typePillTransfer: {
    bgcolor: "info.light",
    color: "info.main",
  },
  trashBtn: {
    border: 1,
    borderColor: "category.cicilan.border",
    bgcolor: "error.light",
    borderRadius: `${radiusTokens.sm}px`,
  },
  twoColGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  noteGroup: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  noteRow: {
    px: 3,
    py: 2,
    borderRadius: `${radiusTokens.sm}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    transition: "border-color 150ms ease, background-color 150ms ease",
    "&:focus-within": {
      borderColor: "brand.pink",
      bgcolor: "background.paper",
    },
  },
  notePrefix: {
    flexShrink: 0,
  },
  noteInput: {
    flex: 1,
    minWidth: 0,
    typography: "body1Semibold",
    color: "text.primary",
    "& input": {
      p: 0,
    },
    "& input::placeholder": {
      color: "text.disabled",
      typography: "body1",
      opacity: 1,
    },
  },
  receiptItemsBox: {
    p: 2,
    borderRadius: `${radiusTokens.sm}px`,
    bgcolor: "grey.50",
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
  },
  receiptItemRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
// #endregion
