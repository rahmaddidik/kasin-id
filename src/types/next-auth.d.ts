import type { DefaultSession } from "next-auth";
import "next-auth";

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    authProvider?: "google" | "demo";
    activeHouseholdId?: string;
  }
}

declare module "next-auth" {
  interface Session {
    user?: DefaultSession["user"] & { id: string };
    accessToken?: string;
    authProvider?: "google" | "demo";
    activeHouseholdId?: string;
  }
}
