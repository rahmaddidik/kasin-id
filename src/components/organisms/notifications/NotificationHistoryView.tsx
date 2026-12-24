"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { BellOff, Settings2 } from "lucide-react";
import { useState } from "react";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { EmptyState } from "@/components/molecules/EmptyState";
import { FilterChipRow } from "@/components/molecules/FilterChipRow";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { SearchInput } from "@/components/molecules/SearchInput";
import { NotificationActivityList } from "@/components/organisms/notifications/NotificationActivityList";
import { NotificationFilterSheet } from "@/components/organisms/notifications/NotificationFilterSheet";
import { NotificationHistorySkeleton } from "@/components/organisms/notifications/NotificationHistorySkeleton";
import {
  NOTIFICATION_RANGE_OPTIONS,
  NOTIFICATION_READ_OPTIONS,
} from "@/constants/notifications";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { NOTIFICATION_TAB_OPTIONS } from "@/constants/transactions";
import { useNotificationHistoryQuery } from "@/hooks/queries/useNotifications";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type { NotificationFilterFormData } from "@/schemas/notification.schema";
import { formatDisplayDate, getReferenceNow } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";
import {
  defaultNotificationFilter,
  notificationDateRange,
} from "@/utils/notificationFilters";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function NotificationHistoryView() {
  const { mode } = useAppWorkspace();
  const { open, replace, searchParams } = useOverlayRoute();
  const now = mode === "demo" ? getReferenceNow() : new Date();
  const [search, setSearch] = useState("");
  const searchValue = useDebouncedValue(search, 300);
  const [advancedFilter, setAdvancedFilter] =
    useState<NotificationFilterFormData>(() => ({
      ...defaultNotificationFilter(now),
      ...(searchParams.get("status") === "unread"
        ? { readStatus: "unread", range: "all" }
        : {}),
    }));
  const category =
    NOTIFICATION_TAB_OPTIONS.find(
      (option) => option.key === searchParams.get("category"),
    )?.key ?? "all";
  const { data: settings } = useHouseholdSettingsQuery();
  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useNotificationHistoryQuery({
    category,
    readStatus: advancedFilter.readStatus,
    search: searchValue.trim(),
    ...notificationDateRange(advancedFilter, now),
  });
  const items = [
    ...new Map(
      (data?.pages.flatMap((page) => page.items) ?? []).map((item) => [
        item.id,
        item,
      ]),
    ).values(),
  ];
  const hasAdvancedFilter =
    advancedFilter.range !== "thirty" || advancedFilter.readStatus !== "all";
  const hasActiveFilter =
    hasAdvancedFilter || category !== "all" || Boolean(search.trim());
  const rangeLabel =
    advancedFilter.range === "custom"
      ? `${formatDisplayDate(new Date(advancedFilter.from))} – ${formatDisplayDate(new Date(advancedFilter.to))}`
      : NOTIFICATION_RANGE_OPTIONS.find(
          (option) => option.value === advancedFilter.range,
        )?.label;
  const reset = () => {
    setSearch("");
    replace({ category: null, status: null });
    setAdvancedFilter(defaultNotificationFilter(now));
  };

  return (
    <Box sx={styles.root}>
      <PageHeader title="Riwayat Notifikasi" showBack />
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Cari notifikasi..."
        endSlot={
          <ChoiceChip
            selected={hasAdvancedFilter}
            icon={<Settings2 size={12} />}
            tone="pink"
            shape="rounded"
            label="Filter"
            onClick={() => open({ [OVERLAY_PARAM.modal]: MODAL_NAME.filter })}
          />
        }
      />
      <FilterChipRow
        options={NOTIFICATION_TAB_OPTIONS.map((option) => ({
          value: option.key,
          label: option.label,
        }))}
        value={category}
        onChange={(value) =>
          replace({ category: value === "all" ? null : value })
        }
      />
      <Typography variant="caption" color="text.secondary">
        {rangeLabel}
        {advancedFilter.readStatus !== "all" &&
          ` · ${NOTIFICATION_READ_OPTIONS.find((option) => option.value === advancedFilter.readStatus)?.label}`}
      </Typography>
      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<NotificationHistorySkeleton />}
        compact
        label="Memuat riwayat notifikasi..."
      >
        {isUnavailableQueryData(error) || (isError && !data) ? (
          <Alert severity="error">Gagal memuat riwayat notifikasi.</Alert>
        ) : (
          <>
            {items.length ? (
              <NotificationActivityList
                items={items}
                now={now}
                masked={settings?.privacyMasked ?? true}
              />
            ) : (
              <EmptyState
                icon={<BellOff size={20} />}
                title="Belum ada notifikasi cocok"
                description="Coba ubah kata kunci atau rentang tanggal."
                actionLabel={hasActiveFilter ? "Reset Filter" : undefined}
                onAction={hasActiveFilter ? reset : undefined}
              />
            )}
            {isFetchNextPageError && (
              <Alert severity="error">
                Gagal memuat notifikasi berikutnya.
              </Alert>
            )}
            {hasNextPage && (
              <Button
                fullWidth
                variant="outlined"
                loading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                Muat Lebih Banyak
              </Button>
            )}
          </>
        )}
      </LoadingContentGate>
      <NotificationFilterSheet
        currentFilter={advancedFilter}
        onApply={setAdvancedFilter}
        onReset={() => setAdvancedFilter(defaultNotificationFilter(now))}
      />
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { flex: 1, display: "flex", flexDirection: "column", gap: 3, pb: 6 },
});
// #endregion
