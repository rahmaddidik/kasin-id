"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
const HISTORY_ROWS = [
  { key: "h1", width: "68%" },
  { key: "h2", width: "54%" },
  { key: "h3", width: "76%" },
  { key: "h4", width: "60%" },
] as const;
// #endregion

// #region MAIN RENDER
export const ChatHistorySkeleton = () => (
  <Box sx={styles.list}>
    {HISTORY_ROWS.map((row) => (
      <Card key={row.key}>
        <Box sx={styles.row}>
          <Box sx={styles.copy}>
            <Skeleton variant="text" width={row.width} height={20} />
            <Skeleton variant="text" width={132} height={14} />
          </Box>
          <Skeleton
            variant="rounded"
            width={sizeTokens.iconSize}
            height={sizeTokens.iconSize}
          />
        </Box>
      </Card>
    ))}
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    py: 3,
    px: 3,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
  },
});
// #endregion
