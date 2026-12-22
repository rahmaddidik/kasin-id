"use client";

// #region IMPORT
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import Typography from "@mui/material/Typography";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/molecules/PageHeader";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import { INCOME_SOURCE_OPTIONS } from "@/constants/transactions";
import { radiusTokens, sizeTokens } from "@/theme/tokens";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { resolveTransactionIcon } from "@/utils/transactionIcons";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function AccountCategories() {
  return (
    <Box sx={styles.root}>
      <PageHeader title="Kategori Transaksi" showBack />
      <SectionHeader title="Pengeluaran & Saving" />
      <Card>
        {CATEGORY_GROUP_KEYS.map((group) => {
          const { label, subCategories } = CATEGORY_GROUPS[group];
          const GroupIcon = resolveTransactionIcon(group, "");
          return (
            <Accordion
              key={group}
              defaultExpanded={group === "operasional"}
              disableGutters
              elevation={0}
            >
              <AccordionSummary
                expandIcon={<ChevronDown size={sizeTokens.iconSizeSmall} />}
              >
                <Box sx={styles.summary}>
                  <Box
                    sx={{
                      ...styles.iconTile,
                      color: `category.${group}.text`,
                      bgcolor: `category.${group}.bg`,
                    }}
                  >
                    <GroupIcon size={sizeTokens.iconSize} />
                  </Box>
                  <Typography variant="body2Semibold">{label}</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <List disablePadding sx={styles.subcategoryList}>
                  {subCategories.map((label) => {
                    const Icon = resolveTransactionIcon(group, label);
                    return (
                      <ListItem
                        key={label}
                        disableGutters
                        sx={styles.subcategoryRow}
                      >
                        <ListItemIcon>
                          <Icon size={sizeTokens.iconSize} />
                        </ListItemIcon>
                        <Typography variant="body2" color="text.secondary">
                          {label}
                        </Typography>
                      </ListItem>
                    );
                  })}
                </List>
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Card>
      <SectionHeader title="Pemasukan" />
      <Card sx={styles.income}>
        <Box sx={styles.incomeGrid}>
          {INCOME_SOURCE_OPTIONS.map((label) => (
            <Typography variant="body2Medium" key={label}>
              {label}
            </Typography>
          ))}
        </Box>
      </Card>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 3, pb: 4 },
  subcategoryList: { pl: 11 },
  subcategoryRow: { gap: 3, py: 2 },
  income: { p: 4 },
  incomeGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 3,
  },
  iconTile: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: sizeTokens.avatarSize,
    height: sizeTokens.avatarSize,
    borderRadius: `${radiusTokens.md}px`,
  },
  summary: { display: "flex", alignItems: "center", gap: 2 },
});
// #endregion
