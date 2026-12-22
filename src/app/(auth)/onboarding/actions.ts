"use server";

import { getSessionServer } from "@/lib/auth";
import { completeOnboarding } from "@/lib/completeOnboarding";
import { getDatabase } from "@/lib/db";
import { deliverPendingInvitationsWithResend } from "@/lib/invitationResend";
import { saveOnboardingProgress } from "@/lib/onboarding";
import { onboardingRequestSchema } from "@/schemas/onboarding.schema";
import type { OnboardingResult } from "@/types/onboarding";

export async function saveOnboardingAction(
  input: unknown,
): Promise<OnboardingResult> {
  const session = await getSessionServer();
  if (session?.authProvider !== "google" || !session.user?.id) {
    return { status: "redirect" };
  }

  const parsed = onboardingRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "Periksa kembali isian langkah ini." };
  }

  try {
    const { householdId, revision, command } = parsed.data;
    const identity = {
      userId: session.user.id,
      activeHouseholdId: session.activeHouseholdId,
    };
    if (command.action === "complete") {
      const pool = getDatabase();
      const result = await completeOnboarding(pool, identity, {
        householdId,
        revision,
        command,
      });
      if (result.status === "completed" && command.values.email.trim()) {
        await deliverPendingInvitationsWithResend(pool).catch(() => undefined);
      }
      return result;
    }
    return await saveOnboardingProgress(getDatabase(), identity, {
      householdId,
      revision,
      command,
    });
  } catch {
    return {
      status: "error",
      message:
        parsed.data.command.action === "complete"
          ? "Pengaturan belum bisa diselesaikan. Silakan coba lagi."
          : "Draf belum tersimpan. Silakan coba lagi.",
    };
  }
}
