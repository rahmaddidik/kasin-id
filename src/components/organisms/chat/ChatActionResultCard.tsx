"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { StatusPill } from "@/components/atoms/StatusPill";
import { PATH } from "@/constants/paths";
import type { ChatActionType } from "@/schemas/chat.schema";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ChatActionResultCardProps {
  actionType: ChatActionType;
  title: string;
  amount: number;
  transactionType: "expense" | "income" | "transfer";
  accountName: string;
  categoryLabel: string;
  displayDate: string;
  impactSummary: string;
  entityId?: string | null;
  family?: boolean;
}
// #endregion

// #region MAIN RENDER
export function ChatActionResultCard({
  actionType,
  title,
  amount,
  transactionType,
  accountName,
  categoryLabel,
  displayDate,
  impactSummary,
  entityId,
  family = false,
}: ChatActionResultCardProps) {
  const statusLabel =
    actionType === "transaction.create"
      ? "Transaksi tersimpan"
      : actionType === "transaction.update"
        ? "Transaksi diperbarui"
        : "Transaksi dihapus";
  const signedAmount =
    transactionType === "income"
      ? amount
      : transactionType === "expense"
        ? -amount
        : amount;
  const linkHref =
    actionType !== "transaction.delete" && entityId
      ? `${PATH.transactions}/${entityId}`
      : null;

  return (
    <Card variant="outlined" sx={styles.card}>
      <Box sx={styles.header}>
        <StatusPill
          label={statusLabel}
          tone="success"
          size="sm"
          icon={<CheckCircle2 size={sizeTokens.iconSizeSmall} />}
        />
      </Box>
      <AmountDisplay
        amount={signedAmount}
        variant="h4"
        signed={transactionType !== "transfer"}
        colorize={transactionType !== "transfer"}
      />
      <Box sx={styles.details}>
        <Typography variant="body2Semibold">
          {title} · {accountName}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {categoryLabel} · {displayDate}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {impactSummary}
        </Typography>
        {family && (
          <Typography variant="caption" color="text.secondary">
            Tercatat di buku kas keluarga.
          </Typography>
        )}
      </Box>
      {linkHref && (
        <Box sx={styles.footer}>
          <Button
            component={Link}
            href={linkHref}
            size="small"
            variant="outlined"
            color="secondary"
            data-chat-interactive="true"
            endIcon={<ArrowUpRight size={sizeTokens.iconSizeSmall} />}
          >
            Lihat transaksi
          </Button>
        </Box>
      )}
    </Card>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    p: 3,
    mt: 2,
    bgcolor: "background.paper",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  details: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  footer: {
    display: "flex",
    justifyContent: "flex-start",
    pt: 1,
  },
});
// #endregion
