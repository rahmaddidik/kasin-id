import { PATH } from "./paths";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const databaseUrl = process.env.DATABASE_URL?.trim();
const sessionSecret =
  process.env.NEXTAUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim();

export const googleAuthConfig =
  googleClientId &&
  googleClientSecret &&
  databaseUrl &&
  sessionSecret &&
  sessionSecret !== "replace-with-a-generated-secret" &&
  sessionSecret !== "kasin-id-local-dev-secret-change-in-production"
    ? { clientId: googleClientId, clientSecret: googleClientSecret }
    : null;

export const demoAuthEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.RUMTA_ENABLE_DEMO_LOGIN === "true" &&
  process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";

export function getSignedInPath(provider?: string, userId?: string) {
  if (!userId) return null;
  if (provider === "google" && googleAuthConfig) return PATH.onboarding;
  if (provider === "demo" && demoAuthEnabled) return PATH.home;
  return null;
}

export const INVITATION_COOKIE = "kasin-id-invitation";
