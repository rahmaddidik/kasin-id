"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { PATH } from "@/constants/paths";
import { INPUT_SOURCE_LABEL } from "@/constants/transactions";
import { radiusTokens } from "@/theme";
import type { Transaction } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { resolveTransactionIcon } from "@/utils/transactionIcons";
// #endregion

// #region INTERFACE
export interface TransactionRowProps {
  transaction: Transaction;
  masked?: boolean;
  showDateInSubtitle?: boolean;
}
// #endregion

// #region MAIN RENDER
export const TransactionRow = ({
  transaction,
  masked = false,
  showDateInSubtitle = false,
}: TransactionRowProps) => {
  const signedAmount =
    transaction.type === "income"
      ? transaction.amount
      : transaction.type === "expense"
        ? -transaction.amount
        : transaction.amount;

  const amountColor =
    transaction.type === "income"
      ? "success"
      : transaction.type === "expense"
        ? "error"
        : "textPrimary";

  const timeOrDate = showDateInSubtitle
    ? `${transaction.displayDate} · ${transaction.displayTime.replace(" WIB", "")}`
    : transaction.displayTime.replace(" WIB", "");

  const Icon = resolveTransactionIcon(
    transaction.categoryGroup,
    transaction.subCategory,
  );

  return (
    <ListItemButton
      component={Link}
      href={`${PATH.transactions}/${transaction.id}`}
    >
      <Box sx={[styles.iconBox, styles[transaction.categoryGroup]]}>
        <Icon size={18} />
      </Box>
      <Box sx={styles.meta}>
        <Typography variant="body2Semibold" noWrap>
          {transaction.title}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          noWrap={!showDateInSubtitle}
        >
          {transaction.accountName} · {INPUT_SOURCE_LABEL[transaction.source]} ·{" "}
          {timeOrDate}
        </Typography>
      </Box>
      <Typography
        variant="body2Semibold"
        color={amountColor}
        data-amount="true"
        sx={styles.amount}
      >
        {formatRupiah(signedAmount, {
          signed: transaction.type !== "transfer",
          masked,
        })}
      </Typography>
    </ListItemButton>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: `${radiusTokens.md}px`,
    border: "1px solid",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  operasional: {
    bgcolor: "category.operasional.bg",
    color: "category.operasional.text",
    borderColor: "category.operasional.border",
  },
  cicilan: {
    bgcolor: "category.cicilan.bg",
    color: "category.cicilan.text",
    borderColor: "category.cicilan.border",
  },
  pendidikan: {
    bgcolor: "category.pendidikan.bg",
    color: "category.pendidikan.text",
    borderColor: "category.pendidikan.border",
  },
  saving: {
    bgcolor: "category.saving.bg",
    color: "category.saving.text",
    borderColor: "category.saving.border",
  },
  meta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  amount: {
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
});
// #endregion
