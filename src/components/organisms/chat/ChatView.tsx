"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import ListItemButton from "@mui/material/ListItemButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  ArrowRight,
  CalendarClock,
  ChartColumn,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { PageHeader } from "@/components/molecules/PageHeader";
import { CHAT_LIMITS } from "@/constants/chat";
import { PATH } from "@/constants/paths";
import { useChatQuota, useOpenChat } from "@/hooks/queries/useChat";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { chatIdSchema } from "@/schemas/chat.schema";
import { sizeTokens } from "@/theme";
import { toTimeInputValue } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatHistory } from "./ChatHistory";
import { ChatRoom } from "./ChatRoom";

// #endregion

// #region INTERFACE
const historyPath = `${PATH.chat}?view=history`;
// #endregion

// #region MAIN RENDER
export function ChatView() {
  const { searchParams } = useOverlayRoute();
  const router = useRouter();
  const { householdName } = useAppWorkspace();
  const { data: settings } = useHouseholdSettingsQuery();
  const quotaQuery = useChatQuota();
  const { showSnackbar } = useSnackbar();
  const openChat = useOpenChat();
  const roomId = searchParams.get("room");
  const showHistory = searchParams.get("view") === "history";
  const masked = settings?.privacyMasked === true;
  const quota = quotaQuery.data;

  const userQuotaText = quota
    ? quota.aiAvailable
      ? `${quota.userRemaining} dari ${quota.userLimit} pesan AI`
      : "AI belum aktif"
    : "Memuat kuota…";
  const householdQuotaText = quota
    ? quota.aiAvailable
      ? `${quota.householdRemaining} dari ${quota.householdLimit}`
      : "Belum aktif"
    : "…";
  const resetText = quota
    ? toTimeInputValue(new Date(quota.resetsAt))
    : "00.00";

  const start = (kind: "private" | "family") => {
    if (kind === "private") {
      router.push(`${PATH.chat}?room=new`);
      return;
    }
    openChat.mutate(
      { kind },
      {
        onSuccess: (id) => router.push(`${PATH.chat}?room=${id}`),
        onError: () =>
          showSnackbar("Ruang chat belum bisa dibuka. Coba lagi.", "error"),
      },
    );
  };

  if (roomId) {
    if (roomId !== "new" && !chatIdSchema.safeParse(roomId).success) {
      return (
        <>
          <PageHeader title="Tanya AI" showBack backFallback={PATH.chat} />
          <Alert severity="warning">Percakapan tidak ditemukan.</Alert>
        </>
      );
    }
    return (
      <ChatRoom
        key={roomId}
        id={roomId === "new" ? undefined : roomId}
        masked={masked}
        householdName={settings?.householdName ?? householdName}
        memberCount={settings?.memberCount}
      />
    );
  }

  return (
    <Box sx={styles.root}>
      <PageHeader
        title="Tanya AI"
        showBack
        backFallback={showHistory ? PATH.chat : PATH.account}
      />
      <Box sx={styles.context}>
        <Wallet size={sizeTokens.iconSizeSmall} />
        <Typography
          variant="body2Semibold"
          color="text.secondary"
          sx={styles.name}
        >
          {settings?.householdName ?? householdName}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {userQuotaText}
        </Typography>
      </Box>
      <Divider sx={styles.divider} />
      {masked && (
        <Alert
          severity="info"
          action={
            <Button component={Link} href={PATH.account}>
              Atur
            </Button>
          }
        >
          Mode privasi aktif. Isi pesan disembunyikan.
        </Alert>
      )}
      {showHistory ? (
        <ChatHistory
          onStart={() => start("private")}
          pending={openChat.isPending}
          masked={masked}
        />
      ) : (
        <Stack spacing={3}>
          <Box sx={styles.heading}>
            <Typography variant="h2">Pilih ruang chat</Typography>
            <Typography variant="body2" color="text.secondary">
              Siapa yang boleh melihat percakapan ini?
            </Typography>
          </Box>
          <Card>
            <ListItemButton
              onClick={() => start("family")}
              disabled={openChat.isPending}
              sx={styles.row}
            >
              <PreferenceIcon>
                <Wallet size={sizeTokens.iconSize} />
              </PreferenceIcon>
              <Box sx={styles.copy}>
                <Typography variant="h5">Room Keluarga</Typography>
                <Typography variant="body2" color="text.secondary">
                  Semua anggota buku kas bisa membaca dan membalas.
                </Typography>
              </Box>
              <ArrowRight size={sizeTokens.iconSize} />
            </ListItemButton>
          </Card>
          <Card>
            <ListItemButton
              onClick={() => start("private")}
              disabled={openChat.isPending}
              sx={styles.row}
            >
              <PreferenceIcon tone="ai">
                <ShieldCheck size={sizeTokens.iconSize} />
              </PreferenceIcon>
              <Box sx={styles.copy}>
                <Typography variant="h5">Chat Pribadi</Typography>
                <Typography variant="body2" color="text.secondary">
                  Hanya kamu yang bisa melihat percakapan ini.
                </Typography>
              </Box>
              <ArrowRight size={sizeTokens.iconSize} />
            </ListItemButton>
          </Card>
          <ListItemButton component={Link} href={historyPath} sx={styles.row}>
            <CalendarClock size={sizeTokens.iconSize} />
            <Typography variant="body2Semibold" sx={styles.copy}>
              Riwayat chat pribadi
            </Typography>
            <ArrowRight size={sizeTokens.iconSize} />
          </ListItemButton>
          <Divider sx={styles.separator} />
          <Box sx={styles.heading}>
            <Typography variant="h5">Batas pesan AI</Typography>
            <Typography variant="body2" color="text.secondary">
              Batas harian adalah {CHAT_LIMITS.dailyUserQuota} pesan per orang
              dan {CHAT_LIMITS.dailyHouseholdQuota} pesan per buku kas. Kuota
              diisi ulang pukul {resetText}.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pesan antaranggota tidak memakai kuota.
            </Typography>
          </Box>
          <Card sx={styles.quota}>
            <ChartColumn size={sizeTokens.iconSize} />
            <Typography
              variant="body2Medium"
              color="text.secondary"
              sx={styles.copy}
            >
              Sisa kuota keluarga
            </Typography>
            <Typography variant="body2Semibold">
              {householdQuotaText}
            </Typography>
          </Card>
        </Stack>
      )}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    pb: (theme) => `max(${theme.spacing(4)}, env(safe-area-inset-bottom))`,
    flex: 1,
  },
  quota: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    p: 4,
    mt: "auto",
    flexShrink: 0,
  },
  context: { display: "flex", alignItems: "center", gap: 2 },
  name: { flex: 1, minWidth: 0, overflowWrap: "anywhere" },
  divider: { mx: -4 },
  separator: { my: 2 },
  heading: { display: "flex", flexDirection: "column", gap: 2, my: 3 },
  row: { gap: 3, py: 4, px: 3.5 },
  copy: { flex: 1, minWidth: 0 },
});
// #endregion
