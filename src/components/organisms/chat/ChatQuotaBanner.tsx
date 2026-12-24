"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ChartColumn } from "lucide-react";
import Link from "next/link";
import { PATH } from "@/constants/paths";
import type { ChatQuota } from "@/schemas/chat.schema";
import { sizeTokens } from "@/theme";
import { toTimeInputValue } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface ChatQuotaBannerProps {
  quota: ChatQuota;
  family: boolean;
  fullView?: boolean;
  onOpenFamilyRoom?: () => void;
}
// #endregion

// #region MAIN RENDER
export function ChatQuotaBanner({
  quota,
  family,
  fullView,
  onOpenFamilyRoom,
}: ChatQuotaBannerProps) {
  const userExhausted = quota.userRemaining === 0;
  const householdExhausted = quota.householdRemaining === 0;
  const resetTime = toTimeInputValue(new Date(quota.resetsAt));
  const title = userExhausted
    ? "Kuota AI kamu hari ini habis"
    : householdExhausted
      ? "Kuota AI buku kas hari ini habis"
      : "Layanan Kasin AI belum tersedia";
  const subtitle = !quota.aiAvailable
    ? "Pesan antaranggota tetap bisa dikirim."
    : family
      ? `Kamu masih bisa mengirim pesan ke keluarga. AI tersedia lagi pukul ${resetTime}.`
      : `Kuota tersedia lagi pukul ${resetTime}. Pesan antaranggota tetap bisa dikirim di Room Keluarga.`;

  if (!fullView) {
    return (
      <Alert severity="warning">
        <Typography variant="body2Semibold">{title}</Typography>
        <Typography variant="body2">{subtitle}</Typography>
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      <Box sx={styles.header}>
        <Typography variant="h2">{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>
      <Card sx={styles.card}>
        <Box sx={styles.row}>
          <ChartColumn size={sizeTokens.iconSizeSmall} />
          <Typography variant="body2Medium" sx={styles.label}>
            Pesan AI kamu
          </Typography>
          <Typography variant="body2Semibold">
            {quota.userUsed} dari {quota.userLimit}
          </Typography>
        </Box>
        <Box sx={styles.row}>
          <ChartColumn size={sizeTokens.iconSizeSmall} />
          <Typography variant="body2Medium" sx={styles.label}>
            Pesan AI keluarga
          </Typography>
          <Typography variant="body2Semibold">
            {quota.householdUsed} dari {quota.householdLimit}
          </Typography>
        </Box>
      </Card>
      <Stack spacing={2}>
        {onOpenFamilyRoom && (
          <Button
            variant="contained"
            color="secondary"
            onClick={onOpenFamilyRoom}
          >
            Buka Room Keluarga
          </Button>
        )}
        <Button
          variant="outlined"
          color="secondary"
          component={Link}
          href={`${PATH.chat}?view=history`}
        >
          Lihat riwayat pribadi
        </Button>
        <Button variant="text" component={Link} href={PATH.account}>
          Kembali ke Akun
        </Button>
      </Stack>
    </Stack>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  header: { display: "flex", flexDirection: "column", gap: 1.5 },
  card: { display: "flex", flexDirection: "column", gap: 2.5, p: 4 },
  row: { display: "flex", alignItems: "center", gap: 2 },
  label: { flex: 1, minWidth: 0 },
});
// #endregion
