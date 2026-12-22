"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PageTransitionProps {
  transitionKey: string;
  children: ReactNode;
  enabled?: boolean;
}

const PAGE_INITIAL = { opacity: 0, y: 14 };
const PAGE_ANIMATE = { opacity: 1, y: 0 };
const PAGE_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const,
};
// #endregion

// #region MAIN RENDER
export const PageTransition = ({
  transitionKey,
  children,
  enabled = true,
}: PageTransitionProps) => {
  if (!enabled) {
    return <Box sx={styles.wrapper}>{children}</Box>;
  }

  return (
    <Box
      key={transitionKey}
      component={motion.div}
      initial={PAGE_INITIAL}
      animate={PAGE_ANIMATE}
      transition={PAGE_TRANSITION}
      sx={styles.wrapper}
    >
      {children}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  wrapper: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
});
// #endregion
