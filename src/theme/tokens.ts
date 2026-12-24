export const brandColors = {
  primaryMain: "#C83E76",
  primaryDark: "#BE185D",
  primaryPink: "#EC6FA0",
  primaryGradientStart: "#E5538B",
  primaryGradient: "linear-gradient(135deg, #E5538B 0%, #C83E76 100%)",
  babyPink: "#F9A8D4",
  pinkTint: "#FFE4E6",
  pinkSoft: "#FCE7F3",
  pinkWash: "#FDF2F8",
  secondaryMain: "#9333EA",
  secondaryDark: "#7E22CE",
  secondaryLight: "#FAF0FF",
  secondaryBorder: "#E9D5FF",
  fabDark: "#0A0A0B",
} as const;

export const neutralColors = {
  50: "#F9FAFB",
  100: "#F3F4F6",
  200: "#E5E7EB",
  300: "#D1D5DB",
  400: "#9CA3AF",
  500: "#6B7280",
  600: "#4B5563",
  700: "#374151",
  800: "#1F2937",
  900: "#111827",
} as const;

export const stateColors = {
  success: "#047857",
  successAlt: "#15803D",
  successBar: "#10B981",
  successBg: "#ECFDF5",
  successPillBg: "#DCFCE7",
  successBorder: "#A7F3D0",
  warning: "#B45309",
  warningBar: "#F59E0B",
  warningBg: "#FFFBEB",
  warningBorder: "#FDE68A",
  warningTrack: "#FEF3C7",
  info: "#1D4ED8",
  infoBar: "#3B82F6",
  infoBg: "#EFF6FF",
  infoBorder: "#BFDBFE",
  error: "#BE123C",
  errorBar: "#F43F5E",
  errorBg: "#FFF1F2",
  errorBorder: "#FECDD3",
} as const;

export const categoryColors = {
  operasional: {
    text: stateColors.info,
    bg: stateColors.infoBg,
    bar: stateColors.infoBar,
    border: stateColors.infoBorder,
  },
  cicilan: {
    text: stateColors.error,
    bg: stateColors.errorBg,
    bar: stateColors.errorBar,
    border: stateColors.errorBorder,
  },
  pendidikan: {
    text: stateColors.warning,
    bg: stateColors.warningBg,
    bar: stateColors.warningBar,
    border: stateColors.warningBorder,
    track: stateColors.warningTrack,
  },
  saving: {
    text: stateColors.success,
    textAlt: stateColors.successAlt,
    bg: stateColors.successBg,
    pillBg: stateColors.successPillBg,
    bar: stateColors.successBar,
    border: stateColors.successBorder,
  },
} as const;

export const surfaceColors = {
  default: "#FFFFFF",
  muted: neutralColors[100],
  subtle: neutralColors[50],
  backdrop: neutralColors[200],
  background: neutralColors[50],
} as const;

export const textColors = {
  main: neutralColors[900],
  secondary: neutralColors[500],
  mutedStrong: neutralColors[600],
  inverse: "#FFFFFF",
} as const;

export const radiusTokens = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  chatBubble: 18,
  chatComposer: 27,
  device: 32,
  full: 48,
  pill: 999,
} as const;

export const elevationTokens = {
  level1: "0px 6px 18px 0px rgba(15, 23, 42, 0.06)",
  level2: "0px 12px 32px 0px rgba(15, 23, 42, 0.08)",
  level4: "0px -8px 28px 0px rgba(15, 23, 42, 0.14)",
  primaryGlow: "0px 6px 14px 0px rgba(236, 111, 160, 0.33)",
  aiGlow: "0px 8px 18px 0px rgba(147, 51, 234, 0.25)",
  loadingMarkGlow: "0px 10px 22px 0px rgba(236, 111, 160, 0.35)",
  sparkDotGlow: "0px 2px 6px 0px rgba(147, 51, 234, 0.4)",
  tabActive: "0px 2px 6px 0px rgba(236, 111, 160, 0.19)",
} as const;

export const sizeTokens = {
  controlHeight: 44,
  controlHeightMedium: 40,
  controlHeightSmall: 36,
  chatComposerHeight: 54,
  touchTargetMin: 44,
  iconSize: 20,
  sendIconSize: 22,
  iconSizeSmall: 16,
  bottomNavHeight: 60,
  fabSize: 60,
  recordingSize: 76,
  recordingActiveSize: 82,
  quickInputStageMinHeight: 186,
  quickInputCameraPreviewMaxHeight: 252,
  mobileMaxWidth: 430,
  headerHeight: 60,
  avatarSize: 36,
  chatAvatarSize: 28,
  accountBadgeHeight: 32,
} as const;

export const fontFamilyTokens = {
  sans: 'var(--font-plus-jakarta-sans), "Helvetica Neue", Arial, sans-serif',
} as const;

export const gradientTokens = {
  loginBudget: `linear-gradient(135deg, ${brandColors.pinkWash}, ${brandColors.pinkSoft} 60%, ${brandColors.secondaryLight})`,
  ambientPinkGlow:
    "radial-gradient(circle, rgba(252, 231, 243, 0.72) 0%, rgba(255, 255, 255, 0) 72%)",
  ambientLavenderGlow:
    "radial-gradient(circle, rgba(233, 213, 255, 0.52) 0%, rgba(250, 240, 255, 0.28) 42%, rgba(255, 255, 255, 0) 74%)",
  fluidProgress:
    "linear-gradient(90deg, #E5538B 0%, #C83E76 60%, #9333EA 100%)",
} as const;

export const googleButtonColors = {
  border: "#747775",
  text: "#1F1F1F",
} as const;
