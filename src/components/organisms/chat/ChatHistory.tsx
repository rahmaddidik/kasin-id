"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { ChevronRight, History } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { PATH } from "@/constants/paths";
import { useChatHistory } from "@/hooks/queries/useChat";
import { sizeTokens } from "@/theme";
import { formatDisplayDate, formatDisplayTime } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface ChatHistoryProps {
  onStart: () => void;
  pending: boolean;
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export function ChatHistory({ onStart, pending, masked }: ChatHistoryProps) {
  const history = useChatHistory();
  const items = history.data?.pages.flatMap((page) => page.items) ?? [];
  const hideTitles =
    masked || history.data?.pages.some((page) => page.privacyMasked);
  return (
    <>
      <Typography variant="h2">Riwayat pribadi</Typography>
      <Typography variant="body2" color="text.secondary">
        Hanya kamu yang bisa membaca chat ini.
      </Typography>
      <LoadingContentGate
        isLoading={history.isPending}
        label="Memuat riwayat chat"
        skeleton={<SkeletonListCard variant="notification" />}
      >
        {history.isError ? (
          <Alert
            severity="error"
            action={
              <Button onClick={() => history.refetch()}>Coba lagi</Button>
            }
          >
            Riwayat belum bisa dimuat.
          </Alert>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<History />}
            title="Belum ada riwayat"
            description="Mulai chat pribadi untuk menyimpan catatan."
          />
        ) : (
          <Box sx={styles.list}>
            {items.map((item) => (
              <Card key={item.id}>
                <ListItemButton
                  component={Link}
                  href={`${PATH.chat}?room=${item.id}`}
                  sx={styles.row}
                >
                  <Box sx={styles.copy}>
                    <Typography variant="subtitle2" noWrap>
                      {hideTitles ? "Chat pribadi" : item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDisplayDate(new Date(item.lastActivityAt))} ·{" "}
                      {formatDisplayTime(new Date(item.lastActivityAt))}
                    </Typography>
                  </Box>
                  <ChevronRight size={sizeTokens.iconSize} />
                </ListItemButton>
              </Card>
            ))}
            {history.hasNextPage && (
              <Button
                loading={history.isFetchingNextPage}
                onClick={() => history.fetchNextPage()}
              >
                Muat lebih banyak
              </Button>
            )}
          </Box>
        )}
      </LoadingContentGate>
      <Typography variant="body2" color="text.secondary">
        Riwayat tersedia selama 30 hari sejak aktivitas terakhir.
      </Typography>
      <Button
        variant="contained"
        color="secondary"
        loading={pending}
        onClick={onStart}
      >
        Mulai chat pribadi
      </Button>
    </>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  list: { display: "flex", flexDirection: "column", gap: 3 },
  row: { gap: 3, py: 3, px: 3 },
  copy: { flex: 1, minWidth: 0 },
});
// #endregion
