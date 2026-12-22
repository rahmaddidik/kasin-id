"use client";

// #region IMPORT
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { Bell } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import { PageHeader } from "@/components/molecules/PageHeader";
import { PATH } from "@/constants/paths";
import { useUnreadNotificationCount } from "@/hooks/queries/useNotifications";
import { sizeTokens } from "@/theme/tokens";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface MainPageHeaderProps {
  title?: string;
  leftSlot?: ReactNode;
  actions?: ReactNode;
  unreadCount?: number;
}
// #endregion

// #region MAIN RENDER
export function MainPageHeader({
  title,
  leftSlot,
  actions,
  unreadCount,
}: MainPageHeaderProps) {
  const fetchedUnreadCount = useUnreadNotificationCount(
    unreadCount === undefined,
  );
  const badgeCount = unreadCount ?? fetchedUnreadCount;

  return (
    <PageHeader
      title={title}
      leftSlot={leftSlot}
      rightSlot={
        <>
          <Box sx={styles.actionsGroup}>
            {actions}
            <IconButton
              component={Link}
              href={PATH.notifications}
              aria-label="Notifikasi"
              sx={styles.iconButton}
            >
              <Badge
                badgeContent={badgeCount}
                color="primary"
                invisible={badgeCount === 0}
              >
                <Bell size={18} />
              </Badge>
            </IconButton>
          </Box>
          <IconButton
            component={Link}
            href={PATH.account}
            aria-label="Akun & Pengaturan"
            sx={styles.avatarButton}
          >
            <UserAvatar />
          </IconButton>
        </>
      }
    />
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  actionsGroup: {
    display: "flex",
    alignItems: "center",
  },
  iconButton: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
    color: "text.primary",
  },
  avatarButton: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
    p: 0,
  },
});
// #endregion
