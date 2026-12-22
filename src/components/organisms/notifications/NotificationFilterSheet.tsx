"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { FormDatePickerField } from "@/components/molecules/FormDatePickerField";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import {
  NOTIFICATION_RANGE_OPTIONS,
  NOTIFICATION_READ_OPTIONS,
} from "@/constants/notifications";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import {
  type NotificationFilterFormData,
  notificationFilterSchema,
} from "@/schemas/notification.schema";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface NotificationFilterSheetProps {
  currentFilter: NotificationFilterFormData;
  onApply: (values: NotificationFilterFormData) => void;
  onReset: () => void;
}
// #endregion

// #region MAIN RENDER
export function NotificationFilterSheet({
  currentFilter,
  onApply,
  onReset,
}: NotificationFilterSheetProps) {
  const { searchParams, close } = useOverlayRoute();
  const isOpen = searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.filter;
  const form = useForm<NotificationFilterFormData>({
    resolver: zodResolver(notificationFilterSchema),
    defaultValues: currentFilter,
  });
  const range = form.watch("range");
  useEffect(() => {
    if (isOpen) form.reset(currentFilter);
  }, [currentFilter, form, isOpen]);

  return (
    <BottomSheet
      open={isOpen}
      title="Filter Riwayat"
      subtitle="Saring notifikasi berdasarkan tanggal dan status baca"
      onClose={close}
      footer={
        <Box sx={styles.actions}>
          <Button
            type="button"
            variant="outlined"
            size="large"
            onClick={() => {
              onReset();
              close();
            }}
          >
            Reset
          </Button>
          <Button
            type="submit"
            form="notification-filter-form"
            variant="contained"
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
          id="notification-filter-form"
          component="form"
          sx={styles.form}
          onSubmit={form.handleSubmit((values) => {
            onApply(values);
            close();
          })}
        >
          <FormSelectField<NotificationFilterFormData>
            name="range"
            label="Rentang Tanggal"
            options={NOTIFICATION_RANGE_OPTIONS}
          />
          {range === "custom" && (
            <Box sx={styles.dates}>
              <FormDatePickerField<NotificationFilterFormData>
                name="from"
                label="Tanggal Mulai"
                required
              />
              <FormDatePickerField<NotificationFilterFormData>
                name="to"
                label="Tanggal Akhir"
                required
              />
            </Box>
          )}
          <FormSelectField<NotificationFilterFormData>
            name="readStatus"
            label="Status Baca"
            options={NOTIFICATION_READ_OPTIONS}
          />
        </Box>
      </FormProvider>
    </BottomSheet>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: { display: "flex", flexDirection: "column", gap: 2.5 },
  dates: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: 2,
  },
  actions: { display: "grid", gridTemplateColumns: "1fr 2fr", gap: 2 },
});
// #endregion
