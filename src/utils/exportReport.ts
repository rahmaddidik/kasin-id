import type {
  Account,
  AnalyticsReportResponse,
  Transaction,
} from "@/types/domain";
import {
  calculateNetWorth,
  filterTransactionsByPeriod,
} from "@/utils/cashflow";
import { formatIsoDate, getReferenceNow } from "@/utils/dateFormat";
import { formatRupiah } from "@/utils/formatCurrency";

const sanitizePdfText = (value: string): string =>
  value
    .replace(/[^\x20-\x7E]/g, (char) => {
      if (char === "→") return "->";
      if (char === "·") return "-";
      if (char === "²") return "2";
      if (char === "–") return "-";
      return " ";
    })
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const LINES_PER_PAGE = 46;

const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const buildPdfBytes = (lines: readonly string[]): Uint8Array => {
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) {
    pages.push(lines.slice(i, i + LINES_PER_PAGE));
  }
  if (pages.length === 0) {
    pages.push([""]);
  }

  const fontObjId = 3 + pages.length * 2;
  const pageIds = pages.map((_, idx) => 3 + idx * 2);
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
  ];

  pages.forEach((pageLines, idx) => {
    const pageId = 3 + idx * 2;
    const contentId = pageId + 1;
    const contentCommands = [
      "BT",
      "/F1 11 Tf",
      "50 770 Td",
      "15 TL",
      ...pageLines.map((line, lineIdx) =>
        lineIdx === 0
          ? `(${sanitizePdfText(line)}) Tj`
          : `T* (${sanitizePdfText(line)}) Tj`,
      ),
      "ET",
    ].join("\n");

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontObjId} 0 R >> >> >>\nendobj\n`,
      `${contentId} 0 obj\n<< /Length ${contentCommands.length} >>\nstream\n${contentCommands}\nendstream\nendobj\n`,
    );
  });

  objects.push(
    `${fontObjId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
  );

  let body = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }

  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new TextEncoder().encode(body);
};

export const downloadReportPdf = ({
  report,
  accounts,
  includeSixMonthTrend,
  includeAiRecommendation,
}: {
  report: AnalyticsReportResponse;
  accounts: readonly Account[];
  includeSixMonthTrend: boolean;
  includeAiRecommendation: boolean;
}): void => {
  const netWorth = calculateNetWorth(accounts);

  const lines: string[] = [
    `KASIN.ID - LAPORAN CASHFLOW (${report.periodTitle})`,
    `Pembanding: ${report.comparisonSubtitle} | Total Transaksi: ${report.txCount}`,
    "------------------------------------------------------------------------",
    `Pemasukan        : ${formatRupiah(report.totalIncome)} (${report.incomeDeltaLabel})`,
    `Pengeluaran      : ${formatRupiah(report.totalExpense)} (${report.expenseDeltaLabel})`,
    `Net Cashflow     : ${formatRupiah(report.netCashflow, { signed: true })} (${report.cashflowDeltaLabel})`,
    `Total Net Worth  : ${formatRupiah(netWorth)}`,
    "",
    report.comparisonSectionTitle.toUpperCase(),
    ...report.categoryComparisons.map(
      (row) =>
        `- ${row.label}${row.shareLabel ? ` (${row.shareLabel})` : ""}: ${row.amountLabel} (${row.deltaLabel})`,
    ),
  ];

  if (includeSixMonthTrend) {
    const trendPoints = report.points.filter((p) => p.current !== null);
    const trendSummary =
      trendPoints.length > 0
        ? trendPoints
            .map(
              (p) =>
                `${p.label}: ${formatRupiah(p.current ?? 0, { compact: true, signed: true })}`,
            )
            .join(" | ")
        : `${report.periodTitle}: ${formatRupiah(report.netCashflow, { compact: true, signed: true })}`;
    lines.push("", "TREN TITIK CASHFLOW PERIODE INI", `- ${trendSummary}`);
  }

  if (includeAiRecommendation) {
    lines.push(
      "",
      `${report.healthTitle.toUpperCase()} (${report.healthBadgeLabel})`,
      report.healthDescription,
    );
  }

  lines.push("", "RINGKASAN AKUN & ASET AKTIF");
  for (const acc of accounts) {
    lines.push(
      `- ${acc.name} (${acc.kind}): ${formatRupiah(acc.balance)}${acc.includeInNetWorth ? "" : " [Non-NetWorth]"}`,
    );
  }

  const pdfBytes = buildPdfBytes(lines);
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  triggerBlobDownload(
    blob,
    `kasin-laporan-${report.period}-${formatIsoDate(getReferenceNow())}.pdf`,
  );
};

const escapeCsv = (value: string | number): string => {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const filterReportTransactions = (
  transactions: readonly Transaction[],
  report: AnalyticsReportResponse,
  referenceDate: Date = getReferenceNow(),
): Transaction[] => {
  const window = report.transactionWindow;
  if (!window) {
    return filterTransactionsByPeriod(
      transactions,
      report.period,
      referenceDate,
    );
  }

  const startsAt = Date.parse(window.startsAt);
  const endsAt = Date.parse(window.endsAt);
  const asOf = Date.parse(window.asOf);
  return transactions.filter((transaction) => {
    const occurredAt = Date.parse(transaction.occurredAt);
    return occurredAt >= startsAt && occurredAt < endsAt && occurredAt <= asOf;
  });
};

export const downloadTransactionsCsv = ({
  report,
  transactions,
  accounts,
}: {
  report: AnalyticsReportResponse;
  transactions: readonly Transaction[];
  accounts: readonly Account[];
}): void => {
  const txHeader = [
    "ID",
    "Tanggal",
    "Waktu",
    "Judul",
    "Merchant",
    "Tipe",
    "Kategori",
    "Sub-Kategori",
    "Akun Sumber",
    "Akun Tujuan",
    "Sumber Input",
    "Nominal",
    "Catatan",
  ].join(",");

  const txRows = transactions.map((tx) =>
    [
      escapeCsv(tx.id),
      escapeCsv(tx.displayDate),
      escapeCsv(tx.displayTime),
      escapeCsv(tx.title),
      escapeCsv(tx.merchant),
      escapeCsv(tx.type),
      escapeCsv(tx.categoryGroup),
      escapeCsv(tx.subCategory),
      escapeCsv(tx.accountName),
      escapeCsv(tx.targetAccountName ?? ""),
      escapeCsv(tx.source),
      tx.amount,
      escapeCsv(tx.note ?? ""),
    ].join(","),
  );

  const accountSection = [
    "",
    "SALDO ASET & REKENING",
    "ID,Nama Akun,Kode,Jenis,Include Net Worth,Saldo",
    ...accounts.map((acc) =>
      [
        escapeCsv(acc.id),
        escapeCsv(acc.name),
        escapeCsv(acc.shortCode),
        escapeCsv(acc.kind),
        acc.includeInNetWorth ? "Ya" : "Tidak",
        acc.balance,
      ].join(","),
    ),
  ];

  const csvContent = `\uFEFF${[txHeader, ...txRows, ...accountSection].join("\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  triggerBlobDownload(
    blob,
    `kasin-mutasi-${report.period}-${formatIsoDate(getReferenceNow())}.csv`,
  );
};

export const buildWhatsappSummaryText = ({
  report,
  includeAiRecommendation,
}: {
  report: AnalyticsReportResponse;
  includeAiRecommendation: boolean;
}): string => {
  const lines = [
    `*Laporan Cashflow Keluarga · ${report.periodTitle}*`,
    `• Masuk: ${formatRupiah(report.totalIncome)} (${report.incomeDeltaLabel})`,
    `• Keluar: ${formatRupiah(report.totalExpense)} (${report.expenseDeltaLabel})`,
    `• Net Cashflow: ${formatRupiah(report.netCashflow, { signed: true })} (${report.cashflowDeltaLabel})`,
    "",
    `*${report.comparisonSectionTitle}*`,
    ...report.categoryComparisons.map(
      (row) => `- ${row.label}: ${row.amountLabel} (${row.deltaLabel})`,
    ),
  ];

  if (includeAiRecommendation) {
    lines.push(
      "",
      `*${report.healthTitle}* (${report.healthBadgeLabel})`,
      report.healthDescription,
    );
  }

  return lines.join("\n");
};
