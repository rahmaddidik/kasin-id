"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { AnalyticsReportResponse } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface AnalyticsCashflowSummaryCardProps {
  report: AnalyticsReportResponse;
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export const AnalyticsCashflowSummaryCard = ({
  report,
  masked,
}: AnalyticsCashflowSummaryCardProps) => {
  const { cashflowSummary, totalIncome, totalExpense, netCashflow } = report;
  const amount = (value: number | undefined) =>
    value === undefined ? "—" : formatRupiah(Math.round(value), { masked });
  const average = (total: number, count: number | undefined) =>
    count === undefined ? undefined : count > 0 ? total / count : 0;
  const rows = [
    {
      label: "Jumlah transaksi",
      income: cashflowSummary?.incomeCount ?? "—",
      expense: cashflowSummary?.expenseCount ?? "—",
    },
    {
      label: "Rata-rata per hari",
      income: amount(average(totalIncome, cashflowSummary?.elapsedDays)),
      expense: amount(average(totalExpense, cashflowSummary?.elapsedDays)),
    },
    {
      label: "Rata-rata per transaksi",
      income: amount(average(totalIncome, cashflowSummary?.incomeCount)),
      expense: amount(average(totalExpense, cashflowSummary?.expenseCount)),
    },
    {
      label: "Total",
      income: amount(totalIncome),
      expense: amount(totalExpense),
    },
  ];

  return (
    <Card sx={styles.card}>
      <Box>
        <Typography variant="subtitle1">Ringkasan Cashflow</Typography>
        <Typography variant="caption" color="textSecondary">
          {report.periodTitle}
        </Typography>
      </Box>
      <Table
        size="small"
        aria-label="Ringkasan pemasukan dan pengeluaran"
        sx={styles.table}
      >
        <TableHead>
          <TableRow>
            <TableCell scope="col">
              <Typography variant="caption" color="textSecondary">
                Ringkasan
              </Typography>
            </TableCell>
            <TableCell align="right" scope="col">
              <Typography variant="labelSemibold" color="success">
                Masuk
              </Typography>
            </TableCell>
            <TableCell align="right" scope="col">
              <Typography variant="labelSemibold" color="error">
                Keluar
              </Typography>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.label}>
              <TableCell scope="row" component="th">
                <Typography variant="caption" color="textSecondary">
                  {row.label}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="caption" color="success">
                  {row.income}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="caption" color="error">
                  {row.expense}
                </Typography>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Divider />
      <Box>
        <Typography variant="caption" color="textSecondary">
          Net Cashflow
        </Typography>
        <Typography
          variant="metric"
          color={
            netCashflow < 0
              ? "error"
              : netCashflow > 0
                ? "success"
                : "textPrimary"
          }
        >
          {formatRupiah(netCashflow, { masked, signed: true })}
        </Typography>
      </Box>
    </Card>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: { p: 3, display: "flex", flexDirection: "column", gap: 1.5 },
  table: {
    "& .MuiTableCell-root": {
      px: 0.5,
      py: 1,
      borderBottom: 0,
      overflowWrap: "anywhere",
    },
  },
});
// #endregion
