import "server-only";
import { cache } from "react";
import { PATH } from "@/constants/paths";
import { getSessionServer } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { readOnboardingContext } from "@/lib/onboarding";

export const getAppEntry = cache(async () => {
  const session = await getSessionServer();
  if (!session?.user?.id) return { kind: "login", path: PATH.login } as const;
  const profile = {
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
  };
  if (session.authProvider === "demo")
    return { kind: "demo", path: PATH.home, profile } as const;
  if (session.authProvider !== "google")
    return { kind: "login", path: PATH.login } as const;

  try {
    const context = await readOnboardingContext(getDatabase(), {
      userId: session.user.id,
      activeHouseholdId: session.activeHouseholdId,
    });
    if (context?.completed) {
      return {
        kind: "home",
        path: PATH.home,
        householdName: context.householdName,
        householdId: context.householdId,
        userId: session.user.id,
        sessionHouseholdId: session.activeHouseholdId,
        role: context.role,
        profile,
      } as const;
    }
    if (context?.role === "owner" && context.progress) {
      return {
        kind: "wizard",
        path: PATH.onboarding,
        householdId: context.householdId,
        progress: context.progress,
      } as const;
    }
    if (context?.role === "member")
      return { kind: "waiting", path: PATH.onboarding } as const;
    return { kind: "unavailable", path: PATH.onboarding } as const;
  } catch {
    return { kind: "retry", path: PATH.onboarding } as const;
  }
});
