"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AiCalloutBannerProps {
  icon?: ReactNode;
  badgeLabel?: string;
  href?: string;
  onClick?: () => void;
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const AiCalloutBanner = ({
  icon,
  badgeLabel,
  href,
  onClick,
  children,
}: AiCalloutBannerProps) => {
  const inner = (
    <>
      {badgeLabel ? (
        <Box sx={styles.badge}>
          {icon}
          <Typography variant="caption" color="inherit">
            {badgeLabel}
          </Typography>
        </Box>
      ) : icon ? (
        <Box sx={styles.iconWrap}>{icon}</Box>
      ) : null}
      <Box sx={styles.content}>{children}</Box>
    </>
  );

  if (href) {
    return (
      <Card sx={styles.card}>
        <CardActionArea
          component={Link}
          href={href}
          onClick={onClick}
          sx={styles.body}
        >
          {inner}
        </CardActionArea>
      </Card>
    );
  }

  if (onClick) {
    return (
      <Card sx={styles.card}>
        <CardActionArea onClick={onClick} sx={styles.body}>
          {inner}
        </CardActionArea>
      </Card>
    );
  }

  return (
    <Card sx={styles.card}>
      <Box sx={styles.body}>{inner}</Box>
    </Card>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "brand.aiBg",
    borderColor: "brand.aiBorder",
    color: "brand.aiText",
  },
  body: {
    p: 2,
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  badge: {
    px: 2,
    py: 0.75,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "secondary.main",
    color: "secondary.contrastText",
    display: "inline-flex",
    alignItems: "center",
    gap: 1,
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  iconWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "brand.aiPurple",
    flexShrink: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
  },
});
// #endregion
