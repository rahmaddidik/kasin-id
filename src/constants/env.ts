import type { AppEnv } from "@/types/env";

export const env: AppEnv = {
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
    (typeof window !== "undefined"
      ? "/api/v1"
      : "http://localhost:3000/api/v1"),
  useMockApi: process.env.NEXT_PUBLIC_USE_MOCK_API !== "false",
  authSecret:
    process.env.NEXTAUTH_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "kasin-id-local-dev-secret-change-in-production",
  isProduction: process.env.NODE_ENV === "production",
};
