"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AmountDisplay,
  type AmountDisplayProps,
} from "@/components/atoms/AmountDisplay";
import { elevationTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface HeroSummaryCardProps {
  title: string;
  amount: number;
  amountColor?: AmountDisplayProps["color"];
  signed?: boolean;
  masked?: boolean;
  headerAccessory?: ReactNode;
  amountSuffix?: string;
  children?: ReactNode;
  href?: string;
}
// #endregion

// #region MAIN RENDER
export const HeroSummaryCard = ({
  title,
  amount,
  amountColor,
  signed,
  masked,
  headerAccessory,
  amountSuffix,
  children,
  href,
}: HeroSummaryCardProps) => {
  const content = (
    <>
      <Box sx={styles.header}>
        <Typography variant="caption" color="text.secondary">
          {title}
        </Typography>
        {typeof headerAccessory === "string" ? (
          <Typography variant="labelSemibold" color="primary.main">
            {headerAccessory}
          </Typography>
        ) : (
          headerAccessory
        )}
      </Box>
      <Box sx={styles.amountRow}>
        <AmountDisplay
          amount={amount}
          variant="heroMetric"
          color={amountColor}
          signed={signed}
          masked={masked}
        />
        {amountSuffix && (
          <Typography variant="labelSemibold" color="text.secondary">
            {amountSuffix}
          </Typography>
        )}
      </Box>
      {children}
    </>
  );

  return (
    <SummaryCard>
      {href ? (
        <CardActionArea component={Link} href={href} sx={styles.content}>
          {content}
        </CardActionArea>
      ) : (
        <Box sx={styles.content}>{content}</Box>
      )}
    </SummaryCard>
  );
};
// #endregion

// #region STYLES
const SummaryCard = styled(Card)(({ theme }) => ({
  borderColor: theme.palette.brand.babyPink,
  boxShadow: elevationTokens.level1,
}));

const styles = generateSxStyle({
  content: {
    p: 4,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 2,
  },
  amountRow: {
    display: "flex",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 1.5,
  },
});
// #endregion
