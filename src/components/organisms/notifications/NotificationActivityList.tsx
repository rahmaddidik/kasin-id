"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import {
  Bell,
  CalendarClock,
  ChartPie,
  ChevronRight,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { useMarkNotificationRead } from "@/hooks/queries/useNotifications";
import { useSnackbar } from "@/hooks/useSnackbar";
import { radiusTokens, sizeTokens } from "@/theme/tokens";
import type { NotificationItem } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { groupNotifications } from "@/utils/notificationFilters";

// #endregion

// #region INTERFACE
interface NotificationActivityListProps {
  items: NotificationItem[];
  now: Date;
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export function NotificationActivityList({
  items,
  now,
  masked,
}: NotificationActivityListProps) {
  const markRead = useMarkNotificationRead();
  const { showSnackbar } = useSnackbar();

  return (
    <>
      {groupNotifications(items, now).map((group) => (
        <Box key={group.key} sx={styles.group}>
          <Typography variant="caption" color="text.secondary">
            {group.label}
          </Typography>
          <Card sx={styles.card}>
            {group.items.map((item) => {
              const Icon =
                item.badgeCode === "BG"
                  ? ChartPie
                  : item.badgeCode === "MB"
                    ? Users
                    : item.category === "ai"
                      ? Sparkles
                      : item.category === "bill"
                        ? CalendarClock
                        : item.badgeCode === "TX"
                          ? Wallet
                          : Bell;
              const tone =
                item.badgeCode === "BG"
                  ? "warning"
                  : item.badgeCode === "MB"
                    ? "success"
                    : item.category === "ai"
                      ? "ai"
                      : item.category === "bill"
                        ? "error"
                        : "info";
              const description =
                masked &&
                (item.category === "ai" ||
                  ["IN", "OK", "PL"].includes(item.badgeCode))
                  ? "Buka detail untuk melihat informasi."
                  : item.description;
              const href =
                item.targetHref.startsWith("/") &&
                !item.targetHref.startsWith("//")
                  ? item.targetHref
                  : "/notifications";
              return (
                <ListItemButton
                  key={item.id}
                  component={Link}
                  href={href}
                  aria-label={
                    item.unread ? `${item.title}, belum dibaca` : item.title
                  }
                  onClick={() => {
                    if (item.unread)
                      markRead.mutate(item.id, {
                        onError: () =>
                          showSnackbar("Gagal menandai notifikasi", "error"),
                      });
                  }}
                >
                  <PreferenceIcon tone={tone}>
                    <Icon size={sizeTokens.iconSize} />
                  </PreferenceIcon>
                  <Box sx={styles.meta}>
                    <Typography variant="body2Semibold">
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.timestampLabel}
                    </Typography>
                  </Box>
                  {item.unread ? (
                    <Box sx={styles.unreadDot} />
                  ) : (
                    <ChevronRight size={sizeTokens.iconSizeSmall} />
                  )}
                </ListItemButton>
              );
            })}
          </Card>
        </Box>
      ))}
    </>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  group: { display: "flex", flexDirection: "column", gap: 1.5 },
  card: { p: 2, display: "flex", flexDirection: "column", gap: 1 },
  meta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
    overflowWrap: "anywhere",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
    flexShrink: 0,
  },
});
// #endregion
