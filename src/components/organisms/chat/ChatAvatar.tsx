"use client";

// #region IMPORT
import Avatar from "@mui/material/Avatar";
import { styled } from "@mui/material/styles";
import { Sparkles, UserRound } from "lucide-react";
import { sizeTokens } from "@/theme";
// #endregion

// #region INTERFACE
export interface ChatAvatarProps {
  author: string;
  assistant: boolean;
}
// #endregion

// #region MAIN RENDER
export function ChatAvatar({ author, assistant }: ChatAvatarProps) {
  const initials = author
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase())
    .join("");

  return (
    <StyledAvatar assistant={assistant} aria-hidden="true">
      {assistant ? <Sparkles size={14} /> : initials || <UserRound size={14} />}
    </StyledAvatar>
  );
}
// #endregion

// #region STYLES
const StyledAvatar = styled(Avatar, {
  shouldForwardProp: (prop) => prop !== "assistant",
})<{ assistant: boolean }>(({ theme, assistant }) => ({
  width: sizeTokens.chatAvatarSize,
  height: sizeTokens.chatAvatarSize,
  flexShrink: 0,
  backgroundColor: assistant
    ? theme.palette.brand.aiBg
    : theme.palette.info.light,
  color: assistant ? theme.palette.brand.aiText : theme.palette.info.main,
  border: assistant ? `1px solid ${theme.palette.brand.aiBorder}` : "none",
  ...theme.typography.caption,
  fontWeight: 600,
}));
// #endregion
