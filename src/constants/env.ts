import type { AppEnv } from "@/types/env";

const LOCAL_DEV_AUTH_SECRET = "kasin-id-local-dev-secret-change-in-production";
const PLACEHOLDER_AUTH_SECRET = "replace-with-a-generated-secret";

const isProduction = process.env.NODE_ENV === "production";
const rawAuthSecret =
  process.env.NEXTAUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || "";
const isValidConfiguredSecret =
  Boolean(rawAuthSecret) &&
  rawAuthSecret !== LOCAL_DEV_AUTH_SECRET &&
  rawAuthSecret !== PLACEHOLDER_AUTH_SECRET;

export const env: AppEnv = {
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
    (typeof window !== "undefined"
      ? "/api/v1"
      : "http://localhost:3000/api/v1"),
  useMockApi: process.env.NEXT_PUBLIC_USE_MOCK_API !== "false",
  authSecret: isProduction
    ? isValidConfiguredSecret
      ? rawAuthSecret
      : ""
    : rawAuthSecret || LOCAL_DEV_AUTH_SECRET,
  isProduction,
};
