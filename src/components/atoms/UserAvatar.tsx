"use client";

// #region IMPORT
import Avatar from "@mui/material/Avatar";
import { styled } from "@mui/material/styles";
import { UserRound } from "lucide-react";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { sizeTokens } from "@/theme/tokens";

// #endregion

// #region INTERFACE
interface UserAvatarProps {
  large?: boolean;
}
// #endregion

// #region MAIN RENDER
export function UserAvatar({ large = false }: UserAvatarProps) {
  const { profile } = useAppWorkspace();
  const initials = (profile?.name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase())
    .join("");

  return (
    <ProfileAvatar large={large} src={profile?.image ?? undefined} alt="">
      {initials || <UserRound size={sizeTokens.iconSize} />}
    </ProfileAvatar>
  );
}
// #endregion

// #region STYLES
const ProfileAvatar = styled(Avatar, {
  shouldForwardProp: (prop) => prop !== "large",
})<UserAvatarProps>(({ theme, large }) => ({
  width: large ? sizeTokens.fabSize : sizeTokens.avatarSize,
  height: large ? sizeTokens.fabSize : sizeTokens.avatarSize,
  backgroundColor: theme.palette.brand.pinkSoft,
  color: theme.palette.primary.dark,
  ...(large ? theme.typography.h2 : theme.typography.body2Semibold),
}));
// #endregion
