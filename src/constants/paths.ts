export const PATH = {
  root: "/",
  login: "/login",
  invite: "/invite",
  account: "/account",
  accountCategories: "/account/categories",
  accountNotificationSettings: "/account/notifications",
  accountInvitations: "/account/invitations",
  onboarding: "/onboarding",
  onboardingComplete: "/onboarding/complete",
  healthz: "/healthz",
  home: "/home",
  analytics: "/analytics",
  budget: "/budget",
  assets: "/assets",
  transactions: "/transactions",
  notifications: "/notifications",
  notificationHistory: "/notifications/history",
  aiReview: "/ai/review",
} as const;

export const PUBLIC_PATHS: readonly string[] = [
  PATH.login,
  PATH.invite,
  PATH.healthz,
  "/api",
  "/manifest.webmanifest",
  "/favicon.ico",
];
