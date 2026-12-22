// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { AccountSignOut } from "@/components/molecules/AccountSignOut";
import { ONBOARDING_STEPS } from "@/constants/onboarding";
import type { OnboardingStep } from "@/schemas/onboarding.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface OnboardingStepLayoutProps {
  step: OnboardingStep;
  title: string;
  description?: string;
  children: ReactNode;
  busy: boolean;
  primaryDisabled?: boolean;
  error?: string;
  primary: string;
  formId?: string;
  onContinue?: () => void;
  onBack?: () => void;
  secondary?: { label: string; onClick: () => void };
  showSignOut?: boolean;
}
// #endregion

// #region MAIN RENDER
export function OnboardingStepLayout({
  step,
  title,
  description,
  children,
  busy,
  primaryDisabled,
  error,
  primary,
  formId,
  onContinue,
  onBack,
  secondary,
  showSignOut,
}: OnboardingStepLayoutProps) {
  const current = ONBOARDING_STEPS.indexOf(step) + 1;
  return (
    <Box sx={styles.root}>
      <Box sx={styles.progressHeader}>
        {onBack && (
          <IconButton
            aria-label="Kembali"
            onClick={onBack}
            disabled={busy}
            sx={styles.back}
          >
            <ArrowLeft size={sizeTokens.iconSize} />
          </IconButton>
        )}
        <Typography variant="body2Semibold" color="textSecondary">
          Langkah {current} dari {ONBOARDING_STEPS.length}
        </Typography>
      </Box>
      <Box sx={styles.progress} aria-hidden="true">
        {ONBOARDING_STEPS.map((key, index) => (
          <Box
            key={key}
            sx={[
              styles.progressTrack,
              { bgcolor: index < current ? "primary.main" : "grey.100" },
            ]}
          />
        ))}
      </Box>
      <Box sx={styles.heading}>
        <Typography variant="h1" component="h1">
          {title}
        </Typography>
        {description && (
          <Typography variant="body1" color="textSecondary">
            {description}
          </Typography>
        )}
      </Box>
      <Box sx={styles.content}>{children}</Box>
      <Box sx={styles.actions}>
        {error && <Alert severity="warning">{error}</Alert>}
        <Button
          variant="contained"
          size="large"
          type={formId ? "submit" : "button"}
          form={formId}
          onClick={onContinue}
          loading={busy}
          disabled={primaryDisabled}
          fullWidth
        >
          {primary}
        </Button>
        {secondary && (
          <Button
            variant="text"
            onClick={secondary.onClick}
            disabled={busy}
            size="large"
          >
            {secondary.label}
          </Button>
        )}
        {showSignOut && <AccountSignOut />}
      </Box>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    px: 2,
    pt: 9,
    pb: 6,
  },
  progressHeader: {
    display: "grid",
    placeItems: "center",
    position: "relative",
    minHeight: sizeTokens.touchTargetMin,
  },
  back: {
    position: "absolute",
    left: 0,
    top: 0,
    minWidth: sizeTokens.touchTargetMin,
  },
  progress: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: 1.5,
    mt: 3,
  },
  progressTrack: {
    height: (theme) => theme.spacing(1),
    borderRadius: `${radiusTokens.pill}px`,
  },
  heading: { display: "grid", gap: 2, mt: 7 },
  content: { flex: 1, display: "grid", alignContent: "start", gap: 4, py: 6 },
  actions: { display: "grid", gap: 2.5 },
});
// #endregion
