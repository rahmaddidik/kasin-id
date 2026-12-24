"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { Fragment } from "react";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
const GROUP_KEYS = ["g1", "g2", "g3", "g4"] as const;
const SUB_KEYS = ["s1", "s2", "s3"] as const;
const INCOME_KEYS = ["i1", "i2", "i3", "i4", "i5", "i6"] as const;
// #endregion

// #region MAIN RENDER
export const AccountCategoriesSkeleton = () => (
  <Box sx={styles.root}>
    <SkeletonPageHeader title="Kategori Transaksi" showBack />
    <Skeleton variant="text" width={156} height={20} />
    <Card>
      {GROUP_KEYS.map((groupKey, index) => (
        <Fragment key={groupKey}>
          {index > 0 && <Divider />}
          <Box sx={styles.accordionHeader}>
            <Box sx={styles.summary}>
              <Skeleton
                variant="rounded"
                width={sizeTokens.avatarSize}
                height={sizeTokens.avatarSize}
              />
              <Skeleton variant="text" width={132} height={18} />
            </Box>
            <Skeleton variant="rounded" width={16} height={16} />
          </Box>
          {index === 0 && (
            <Box sx={styles.subcategoryList}>
              {SUB_KEYS.map((subKey) => (
                <Box key={subKey} sx={styles.subcategoryRow}>
                  <Skeleton variant="rounded" width={20} height={20} />
                  <Skeleton variant="text" width="54%" height={16} />
                </Box>
              ))}
            </Box>
          )}
        </Fragment>
      ))}
    </Card>
    <Skeleton variant="text" width={96} height={20} />
    <Card sx={styles.income}>
      <Box sx={styles.incomeGrid}>
        {INCOME_KEYS.map((key) => (
          <Skeleton key={key} variant="text" width="76%" height={18} />
        ))}
      </Box>
    </Card>
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    pb: 4,
  },
  accordionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    px: 4,
    py: 3,
  },
  summary: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  subcategoryList: {
    pl: 11,
    pr: 4,
    pb: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  subcategoryRow: {
    display: "flex",
    alignItems: "center",
    gap: 3,
  },
  income: {
    p: 4,
  },
  incomeGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 3,
  },
});
// #endregion
