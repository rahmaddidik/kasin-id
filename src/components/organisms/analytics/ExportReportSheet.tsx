"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  useAccountsQuery,
  useTransactionsQuery,
} from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type ExportReportFormData,
  exportReportSchema,
} from "@/schemas/export.schema";
import type { AnalyticsReportResponse } from "@/types/domain";
import { getReferenceNow } from "@/utils/dateFormat";
import {
  buildWhatsappSummaryText,
  downloadReportPdf,
  downloadTransactionsCsv,
  filterReportTransactions,
} from "@/utils/exportReport";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ExportReportSheetProps {
  report: AnalyticsReportResponse;
  masked: boolean;
}

const FORMAT_OPTIONS: readonly {
  key: ExportReportFormData["format"];
  title: string;
  subtitle: string;
}[] = [
  {
    key: "pdf",
    title: "PDF Ringkas Keluarga (.pdf)",
    subtitle: "Grafik tren, 4 kategori & insight Kasin.ID",
  },
  {
    key: "csv",
    title: "Spreadsheet Mutasi (.xlsx / CSV)",
    subtitle: "Tabel detail transaksi & saldo akun bank",
  },
  {
    key: "whatsapp",
    title: "Ringkasan Siap Kirim WhatsApp",
    subtitle: "Teks singkat untuk dibagikan ke pasangan / keluarga",
  },
] as const;
// #endregion

// #region MAIN RENDER
export const ExportReportSheet = ({
  report,
  masked,
}: ExportReportSheetProps) => {
  const { mode } = useAppWorkspace();
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.exportReport;
  const { data: accounts, isFetching: accountsFetching } = useAccountsQuery({
    enabled: isOpen,
  });
  const { data: txResponse, isFetching: transactionsFetching } =
    useTransactionsQuery({}, { enabled: isOpen });
  const [copiedPreview, setCopiedPreview] = useState(false);

  const form = useForm<ExportReportFormData>({
    resolver: zodResolver(exportReportSchema),
    defaultValues: {
      format: "pdf",
      includeSixMonthTrend: true,
      includeAiRecommendation: true,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setCopiedPreview(false);
  }, [isOpen]);

  const selectedFormat = form.watch("format");
  const transactions = filterReportTransactions(
    txResponse?.items ?? [],
    report,
    mode === "demo" ? getReferenceNow() : new Date(),
  );
  const includeSixMonthTrend = form.watch("includeSixMonthTrend");
  const includeAiRecommendation = form.watch("includeAiRecommendation");

  const whatsappText = buildWhatsappSummaryText({
    report,
    includeAiRecommendation,
  });

  const handleExport = form.handleSubmit(async (values) => {
    try {
      if (values.format === "pdf") {
        if (!accounts) throw new Error("Data rekening belum tersedia.");
        downloadReportPdf({
          report,
          accounts,
          includeSixMonthTrend: values.includeSixMonthTrend,
          includeAiRecommendation: values.includeAiRecommendation,
        });
        showSnackbar("PDF laporan cashflow berhasil diunduh", "success");
        close();
        return;
      }

      if (values.format === "csv") {
        if (!accounts || !txResponse)
          throw new Error("Data transaksi atau rekening belum tersedia.");
        downloadTransactionsCsv({
          report,
          transactions,
          accounts,
        });
        showSnackbar("Spreadsheet mutasi CSV berhasil diunduh", "success");
        close();
        return;
      }

      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard tidak tersedia di browser ini.");
      await navigator.clipboard.writeText(whatsappText);
      setCopiedPreview(true);
      showSnackbar("Ringkasan WhatsApp disalin ke clipboard", "success");
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal mengekspor laporan",
        "error",
      );
    }
  });

  return (
    <BottomSheet
      open={isOpen}
      title="Export Laporan Cashflow"
      subtitle="Bagikan ringkasan keuangan bulanan keluarga"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="export-report-form"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          disabled={
            selectedFormat !== "whatsapp" &&
            (accountsFetching ||
              (selectedFormat === "csv" && transactionsFetching))
          }
        >
          {selectedFormat === "whatsapp"
            ? copiedPreview
              ? "Tersalin · Salin Ulang Ringkasan"
              : "Salin Ringkasan WhatsApp"
            : "Unduh & Bagikan Laporan"}
        </Button>
      }
    >
      <FormProvider {...form}>
        <Box
          id="export-report-form"
          component="form"
          onSubmit={handleExport}
          sx={styles.form}
        >
          <Card sx={styles.summaryCard}>
            <Box sx={styles.textStack}>
              <Typography variant="body2Semibold" color="primary.main">
                Laporan Cashflow · {report.periodTitle}
              </Typography>
              <Typography variant="caption" color="primary.dark">
                Masuk{" "}
                {formatRupiah(report.totalIncome, { compact: true, masked })} ·
                Keluar{" "}
                {formatRupiah(report.totalExpense, { compact: true, masked })} ·{" "}
                {report.txCount} Transaksi
              </Typography>
            </Box>
            <StatusPill
              size="sm"
              tone={report.netCashflow >= 0 ? "success" : "error"}
              label={formatRupiah(report.netCashflow, {
                compact: true,
                signed: true,
                masked,
              })}
            />
          </Card>

          <Card sx={styles.formatContainerCard}>
            <Typography variant="overline" color="text.secondary">
              PILIH FORMAT EKSPOR
            </Typography>
            <Box sx={styles.formatStack}>
              {FORMAT_OPTIONS.map((option) => {
                const selected = selectedFormat === option.key;
                return (
                  <Button
                    key={option.key}
                    type="button"
                    onClick={() => form.setValue("format", option.key)}
                    variant="actionCard"
                    fullWidth
                    aria-pressed={selected}
                  >
                    <Box sx={styles.textStack}>
                      <Typography variant="body2Semibold" color="textPrimary">
                        {option.title}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {option.key === "csv"
                          ? `Tabel detail ${txResponse ? transactions.length : report.txCount} transaksi & saldo ${accounts?.length ?? 0} akun`
                          : option.subtitle}
                      </Typography>
                    </Box>
                    {selected && (
                      <Chip
                        component="span"
                        color="primary"
                        size="small"
                        label="Terpilih"
                        sx={styles.selectedBadge}
                      />
                    )}
                  </Button>
                );
              })}
            </Box>
          </Card>

          <Card sx={styles.optionsCard}>
            <Box sx={styles.toggleRow}>
              <Typography variant="caption" color="text.primary">
                Sertakan Grafik Tren 6 Bulan
              </Typography>
              <Box sx={styles.toggleRight}>
                <Typography
                  variant="caption"
                  color={
                    includeSixMonthTrend ? "success.main" : "text.secondary"
                  }
                >
                  {includeSixMonthTrend ? "Ya · Aktif" : "Nonaktif"}
                </Typography>
                <Controller
                  control={form.control}
                  name="includeSixMonthTrend"
                  render={({ field }) => (
                    <Switch
                      slotProps={{
                        input: { "aria-label": "Sertakan Grafik Tren 6 Bulan" },
                      }}
                      size="small"
                      checked={field.value}
                      onChange={(_, checked) => field.onChange(checked)}
                    />
                  )}
                />
              </Box>
            </Box>

            <Box sx={styles.toggleRow}>
              <Typography variant="caption" color="text.primary">
                Rekomendasi Kesehatan Finansial AI
              </Typography>
              <Box sx={styles.toggleRight}>
                <Typography
                  variant="caption"
                  color={
                    includeAiRecommendation ? "success.main" : "text.secondary"
                  }
                >
                  {includeAiRecommendation ? "Ya · Aktif" : "Nonaktif"}
                </Typography>
                <Controller
                  control={form.control}
                  name="includeAiRecommendation"
                  render={({ field }) => (
                    <Switch
                      slotProps={{
                        input: {
                          "aria-label": "Rekomendasi Kesehatan Finansial AI",
                        },
                      }}
                      size="small"
                      checked={field.value}
                      onChange={(_, checked) => field.onChange(checked)}
                    />
                  )}
                />
              </Box>
            </Box>
          </Card>

          {selectedFormat === "whatsapp" && (
            <Card sx={styles.previewBox}>
              <Typography variant="overline" color="text.secondary">
                PRATINJAU PESAN WHATSAPP
              </Typography>
              <Typography variant="caption" color="text.primary">
                {whatsappText}
              </Typography>
            </Card>
          )}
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
    gap: 2,
  },
  textStack: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
    textAlign: "left",
  },
  summaryCard: {
    p: 2.5,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
    bgcolor: "brand.pinkWash",
    border: 1,
    borderColor: "brand.babyPink",
  },
  formatContainerCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  formatStack: {
    display: "flex",
    flexDirection: "column",
    gap: 1.25,
  },
  selectedBadge: {
    height: 24,
  },
  optionsCard: {
    p: 2,
    display: "flex",
    flexDirection: "column",
    gap: 1,
    border: 1,
    borderColor: "divider",
  },
  toggleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  toggleRight: {
    display: "flex",
    alignItems: "center",
    gap: 0.75,
  },
  previewBox: {
    p: 2,
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    whiteSpace: "pre-line",
  },
});
// #endregion
