"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { ReceiptText, Settings2 } from "lucide-react";
import { useState } from "react";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { StatusPill } from "@/components/atoms/StatusPill";
import { EmptyState } from "@/components/molecules/EmptyState";
import { FilterChipRow } from "@/components/molecules/FilterChipRow";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { SearchInput } from "@/components/molecules/SearchInput";
import { TransactionRow } from "@/components/molecules/TransactionRow";
import { TransactionFilterSheet } from "@/components/organisms/transactions/TransactionFilterSheet";
import { TransactionsSkeleton } from "@/components/organisms/transactions/TransactionsSkeleton";
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useTransactionsQuery } from "@/hooks/queries/useTransactions";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type { TransactionFilterFormData } from "@/schemas/transaction.schema";
import type { CategoryGroupKey } from "@/types/domain";
import { formatShortMonthYear, getReferenceNow } from "@/utils/dateFormat";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
const DEFAULT_FILTER: TransactionFilterFormData = {
  type: "all",
  accountId: "all",
  source: "all",
};

const CATEGORY_CHIPS: readonly {
  value: CategoryGroupKey | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua" },
  { value: "operasional", label: CATEGORY_GROUPS.operasional.label },
  { value: "cicilan", label: CATEGORY_GROUPS.cicilan.label },
  { value: "pendidikan", label: CATEGORY_GROUPS.pendidikan.label },
  { value: "saving", label: CATEGORY_GROUPS.saving.label },
];

const isCategoryGroupKey = (value: string | null): value is CategoryGroupKey =>
  value !== null && (CATEGORY_GROUP_KEYS as readonly string[]).includes(value);
// #endregion

// #region MAIN RENDER
export const TransactionsView = () => {
  const { mode } = useAppWorkspace();
  const { open, replace, searchParams } = useOverlayRoute();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const categoryParam = searchParams.get("category");
  const categoryGroup: CategoryGroupKey | "all" = isCategoryGroupKey(
    categoryParam,
  )
    ? categoryParam
    : "all";
  const [advancedFilter, setAdvancedFilter] =
    useState<TransactionFilterFormData>(DEFAULT_FILTER);

  const handleChangeCategory = (nextCategory: CategoryGroupKey | "all") => {
    replace({ category: nextCategory === "all" ? null : nextCategory });
  };

  const { data: settings } = useHouseholdSettingsQuery();
  const masked = Boolean(settings?.privacyMasked);

  const { data, isLoading, error } = useTransactionsQuery({
    search: debouncedSearch,
    categoryGroup,
    type: advancedFilter.type,
    accountId: advancedFilter.accountId,
    source: advancedFilter.source,
  });

  const hasAdvancedFilter =
    advancedFilter.type !== "all" ||
    advancedFilter.accountId !== "all" ||
    advancedFilter.source !== "all";

  const hasActiveFilter =
    categoryGroup !== "all" || hasAdvancedFilter || Boolean(search.trim());

  const resetAllFilters = () => {
    setSearch("");
    replace({ category: null });
    setAdvancedFilter(DEFAULT_FILTER);
  };

  return (
    <Box sx={styles.root}>
      <PageHeader
        title="Riwayat Transaksi"
        showBack
        rightSlot={
          <StatusPill
            label={
              data?.periodLabel ??
              formatShortMonthYear(
                mode === "demo" ? getReferenceNow() : new Date(),
              )
            }
            tone="ai"
          />
        }
      />

      <SearchInput
        value={search}
        placeholder="Cari toko, kategori, atau rekening..."
        onChange={setSearch}
        endSlot={
          <ChoiceChip
            selected={hasAdvancedFilter}
            icon={<Settings2 size={12} />}
            tone="pink"
            shape="rounded"
            onClick={() => open({ [OVERLAY_PARAM.modal]: MODAL_NAME.filter })}
            label={"Filter"}
          />
        }
      />

      <FilterChipRow
        options={CATEGORY_CHIPS}
        value={categoryGroup}
        onChange={handleChangeCategory}
      />

      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<TransactionsSkeleton />}
        compact
        label="Memuat riwayat transaksi..."
        subtitle="Mengambil catatan pemasukan & pengeluaran keluarga"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat daftar transaksi.</Alert>
        ) : (
          <>
            <Card sx={styles.summaryStrip}>
              <Box sx={styles.summaryItem}>
                <Typography variant="caption" color="text.secondary">
                  Total Masuk
                </Typography>
                <AmountDisplay
                  amount={data.totalIncome}
                  variant="body2Semibold"
                  signed
                  colorize
                  masked={masked}
                />
              </Box>
              <Box sx={styles.summaryItem}>
                <Typography variant="caption" color="text.secondary">
                  Total Keluar
                </Typography>
                <AmountDisplay
                  amount={-data.totalExpense}
                  variant="body2Semibold"
                  signed
                  colorize
                  masked={masked}
                />
              </Box>
            </Card>

            {data.groups.length === 0 ? (
              <EmptyState
                icon={<ReceiptText size={20} />}
                title="Belum ada transaksi cocok"
                description="Coba ubah kata kunci pencarian atau reset filter kategori & rekening."
                actionLabel={hasActiveFilter ? "Reset Filter" : undefined}
                onAction={hasActiveFilter ? resetAllFilters : undefined}
              />
            ) : (
              data.groups.map((group) => (
                <Box key={group.key} sx={styles.groupBlock}>
                  <Box sx={styles.groupHeader}>
                    <Typography variant="overline" color="text.secondary">
                      {group.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {group.count} Tx · Net{" "}
                      {formatRupiah(group.netAmount, { signed: true, masked })}
                    </Typography>
                  </Box>
                  <Card sx={styles.groupCard}>
                    {group.transactions.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        transaction={tx}
                        showDateInSubtitle
                        masked={masked}
                      />
                    ))}
                  </Card>
                </Box>
              ))
            )}
          </>
        )}
      </LoadingContentGate>

      <TransactionFilterSheet
        currentFilter={advancedFilter}
        onApply={setAdvancedFilter}
        onReset={() => setAdvancedFilter(DEFAULT_FILTER)}
      />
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
    pb: 6,
  },
  summaryStrip: {
    p: 3,
    bgcolor: "grey.50",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 3,
  },
  summaryItem: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  groupBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  groupHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  groupCard: {
    p: 2,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
});
// #endregion
