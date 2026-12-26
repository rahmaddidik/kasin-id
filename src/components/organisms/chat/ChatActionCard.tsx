"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { Pencil, RefreshCw, ShieldAlert } from "lucide-react";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { StatusPill } from "@/components/atoms/StatusPill";
import type { ChatAction } from "@/schemas/chat.schema";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatActionResultCard } from "./ChatActionResultCard";
// #endregion

// #region INTERFACE
export interface ChatActionCardProps {
  action: ChatAction;
  family: boolean;
  busy?: boolean;
  onConfirm: (action: ChatAction) => void;
  onEdit: (action: ChatAction) => void;
  onCancel: (action: ChatAction) => void;
}
// #endregion

// #region MAIN RENDER
export function ChatActionCard({
  action,
  family,
  busy = false,
  onConfirm,
  onEdit,
  onCancel,
}: ChatActionCardProps) {
  if (action.status === "confirmed" && action.result) {
    return (
      <ChatActionResultCard
        actionType={action.actionType}
        title={action.result.title}
        amount={action.result.amount}
        transactionType={action.result.transactionType}
        accountName={action.result.accountName}
        categoryLabel={action.result.categoryLabel}
        displayDate={action.result.displayDate}
        impactSummary={action.result.impactSummary}
        entityId={action.result.entityId}
        family={family}
      />
    );
  }

  if (action.status !== "pending") {
    const label =
      action.status === "cancelled"
        ? "Draf dibatalkan"
        : action.status === "superseded"
          ? "Digantikan versi baru"
          : "Draf kedaluwarsa";
    return (
      <Card variant="outlined" sx={styles.mutedCard}>
        <Box sx={styles.header}>
          <Typography variant="caption" color="text.secondary">
            {action.preview.title}
          </Typography>
          <StatusPill label={label} tone="neutral" size="sm" />
        </Box>
      </Card>
    );
  }

  const { preview } = action;
  const isExpired = new Date(action.expiresAt).getTime() <= Date.now();
  const signedAmount =
    preview.transactionType === "income"
      ? preview.amount
      : preview.transactionType === "expense"
        ? -preview.amount
        : preview.amount;

  const canEdit = action.actionType !== "transaction.delete";
  const visibilityNote = family
    ? "Hanya kamu yang melihat draf ini. Setelah disimpan, anggota keluarga bisa melihat transaksi di buku kas."
    : "Chat ini tetap pribadi. Transaksi akan terlihat oleh anggota buku kas.";

  return (
    <Card variant="outlined" sx={styles.card}>
      <Box sx={styles.header}>
        <StatusPill
          label={preview.heading}
          tone={preview.destructive ? "error" : "ai"}
          size="sm"
        />
        {action.version > 1 && (
          <Typography variant="caption" color="text.secondary">
            v{action.version}
          </Typography>
        )}
      </Box>

      <AmountDisplay
        amount={signedAmount}
        variant="h3"
        signed={preview.transactionType !== "transfer"}
        colorize={preview.transactionType !== "transfer"}
      />

      <Box sx={styles.rows}>
        <Box sx={styles.row}>
          <Typography variant="caption" color="text.secondary">
            Catatan
          </Typography>
          <Typography variant="body2Medium" sx={styles.rowValue}>
            {preview.title}
          </Typography>
        </Box>
        <Box sx={styles.row}>
          <Typography variant="caption" color="text.secondary">
            Rekening
          </Typography>
          <Typography variant="body2Medium" sx={styles.rowValue}>
            {preview.accountName}
          </Typography>
        </Box>
        <Box sx={styles.row}>
          <Typography variant="caption" color="text.secondary">
            Kategori
          </Typography>
          <Typography variant="body2Medium" sx={styles.rowValue}>
            {preview.categoryLabel}
          </Typography>
        </Box>
        <Box sx={styles.row}>
          <Typography variant="caption" color="text.secondary">
            Tanggal
          </Typography>
          <Typography variant="body2Medium" sx={styles.rowValue}>
            {preview.displayDate}
          </Typography>
        </Box>
      </Box>

      {preview.changes && preview.changes.length > 0 && (
        <Box sx={styles.changesBox}>
          <Typography variant="caption" color="text.secondary">
            Perubahan:
          </Typography>
          {preview.changes.map((change) => (
            <Typography key={change.label} variant="caption">
              {change.label}: {change.before} → {change.after}
            </Typography>
          ))}
        </Box>
      )}

      {preview.duplicateCandidates &&
        preview.duplicateCandidates.length > 0 && (
          <Alert severity="warning">
            Ada transaksi serupa dalam 24 jam terakhir:{" "}
            {preview.duplicateCandidates
              .map((d) => `${d.title} (${d.displayDate})`)
              .join(", ")}
            .
          </Alert>
        )}

      <Divider />

      <Box sx={styles.noticeBlock}>
        <Typography variant="caption" color="text.secondary">
          {visibilityNote}
        </Typography>
        <Typography variant="caption" color="text.primary">
          {preview.impactSummary}
        </Typography>
        {isExpired && (
          <Box sx={styles.expiredRow}>
            <ShieldAlert size={sizeTokens.iconSizeSmall} />
            <Typography variant="caption" color="warning.main">
              Batas waktu draf 10 menit berakhir. Perbarui pratinjau sebelum
              menyimpan.
            </Typography>
          </Box>
        )}
      </Box>

      <Box sx={styles.actions}>
        <Button
          variant="contained"
          color={preview.destructive ? "error" : "primary"}
          size="small"
          disabled={busy}
          loading={busy}
          data-chat-interactive="true"
          startIcon={
            isExpired ? (
              <RefreshCw size={sizeTokens.iconSizeSmall} />
            ) : undefined
          }
          onClick={() => onConfirm(action)}
        >
          {isExpired ? "Perbarui & tinjau ulang" : preview.confirmLabel}
        </Button>
        {canEdit && !isExpired && (
          <Button
            variant="outlined"
            color="secondary"
            size="small"
            disabled={busy}
            data-chat-interactive="true"
            startIcon={<Pencil size={sizeTokens.iconSizeSmall} />}
            onClick={() => onEdit(action)}
          >
            Ubah
          </Button>
        )}
        <Button
          variant="text"
          color="secondary"
          size="small"
          disabled={busy}
          data-chat-interactive="true"
          onClick={() => onCancel(action)}
        >
          Batal
        </Button>
      </Box>
    </Card>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
    p: 3.5,
    mt: 2,
    bgcolor: "background.paper",
  },
  mutedCard: {
    display: "flex",
    flexDirection: "column",
    px: 3,
    py: 2,
    mt: 1.5,
    bgcolor: "grey.50",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  rows: {
    display: "flex",
    flexDirection: "column",
    gap: 1.25,
  },
  row: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 3,
  },
  rowValue: {
    textAlign: "right",
    overflowWrap: "anywhere",
  },
  changesBox: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    p: 2,
    borderRadius: 1,
    bgcolor: "grey.50",
  },
  noticeBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  expiredRow: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    color: "warning.main",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 1.5,
    pt: 0.5,
  },
});
// #endregion
