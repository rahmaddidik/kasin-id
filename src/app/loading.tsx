// #region IMPORT
import Box from "@mui/material/Box";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default function RootLoading() {
  return (
    <Box sx={styles.root}>
      <LoadingSpinner delayMs={0} label="Menyiapkan Kasin.ID..." />
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    width: "100%",
    maxWidth: sizeTokens.mobileMaxWidth,
    height: "100%",
    mx: "auto",
    px: 4,
    display: "flex",
    flexDirection: "column",
    bgcolor: "background.paper",
  },
});
// #endregion
