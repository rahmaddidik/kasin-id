"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { Check, ChevronRight, Wallet } from "lucide-react";
import { PreferenceIcon } from "@/components/atoms/PreferenceIcon";
import { useHouseholdSelection } from "@/hooks/queries/useHouseholdSelection";
import { sizeTokens } from "@/theme/tokens";
import type { HouseholdMembership } from "@/types/workspace";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface HouseholdSwitcherProps {
  memberships: HouseholdMembership[];
  activeHouseholdId?: string;
}
// #endregion

// #region MAIN RENDER
export function HouseholdSwitcher({
  memberships,
  activeHouseholdId,
}: HouseholdSwitcherProps) {
  const { mutation, ready } = useHouseholdSelection(activeHouseholdId);
  if (!memberships.length) return null;
  const hasOwner = memberships.some((item) => item.role === "owner");
  return (
    <Box sx={styles.root}>
      <Typography variant="h3">Ganti buku kas</Typography>
      <Card>
        {memberships.map((item, index) => (
          <Box key={item.id}>
            {index > 0 && <Divider />}
            <ListItemButton
              selected={item.id === activeHouseholdId}
              disabled={
                !ready || mutation.isPending || item.id === activeHouseholdId
              }
              onClick={() => mutation.mutate(item.id)}
              sx={styles.row}
            >
              <PreferenceIcon>
                <Wallet size={sizeTokens.iconSize} />
              </PreferenceIcon>
              <Box sx={styles.details}>
                <Typography variant="body2Semibold">{item.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.role === "owner" ? "Pemilik" : "Anggota"}
                  {item.isDefault && " · Default"}
                  {!item.completed && " · Belum siap"}
                </Typography>
              </Box>
              {item.id === activeHouseholdId ? (
                <Check size={sizeTokens.iconSizeSmall} />
              ) : (
                <ChevronRight size={sizeTokens.iconSizeSmall} />
              )}
            </ListItemButton>
          </Box>
        ))}
        {!hasOwner && (
          <Box sx={styles.create}>
            <Button
              variant="outlined"
              fullWidth
              disabled={!ready || mutation.isPending}
              onClick={() => mutation.mutate("own")}
            >
              Buat buku kas sendiri
            </Button>
          </Box>
        )}
      </Card>
      {mutation.isError && (
        <Alert severity="error">{mutation.error.message}</Alert>
      )}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 2.5 },
  row: { display: "flex", alignItems: "center", gap: 3, px: 3.5, py: 3 },
  details: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  create: { p: 3 },
});
// #endregion
