"use client";

// #region IMPORT
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PATH } from "@/constants/paths";
import { useOnboarding } from "@/hooks/queries/useOnboarding";
import type { OnboardingCommand } from "@/schemas/onboarding.schema";
import type { OnboardingProgress } from "@/types/onboarding";
import {
  OnboardingAssetPanel,
  OnboardingIncomePanel,
  OnboardingIntroduction,
  OnboardingInvitePanel,
} from "./OnboardingBasicSteps";
import { OnboardingBudgetPanel } from "./OnboardingBudgetPanel";
import { OnboardingExpensePanel } from "./OnboardingExpensePanel";

// #endregion

// #region INTERFACE
interface OnboardingWizardProps {
  householdId: string;
  initialProgress: OnboardingProgress;
}
// #endregion

// #region MAIN RENDER
const panels = {
  introduction: OnboardingIntroduction,
  income: OnboardingIncomePanel,
  budget: OnboardingBudgetPanel,
  primary_asset: OnboardingAssetPanel,
  first_expense: OnboardingExpensePanel,
  invite: OnboardingInvitePanel,
};

export function OnboardingWizard({
  householdId,
  initialProgress,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const { progress, mutation } = useOnboarding(householdId, initialProgress);
  const Panel = panels[progress.step];

  const handleCommand = async (command: OnboardingCommand) => {
    if (mutation.isPending) return;
    setError(undefined);
    try {
      const result = await mutation.mutateAsync({
        householdId,
        revision: progress.revision,
        command,
      });
      if (result.status === "completed") {
        router.replace(PATH.onboardingComplete);
      } else if (result.status === "redirect") {
        router.replace(PATH.root);
      } else if (result.status === "error") {
        setError(result.message);
      } else if (result.status === "conflict") {
        setError(
          "Perubahan dari perangkat lain sudah dimuat. Periksa draf terbaru.",
        );
      }
    } catch {
      setError(
        command.action === "complete"
          ? "Periksa koneksi, lalu coba selesaikan pengaturan lagi."
          : "Draf belum tersimpan. Periksa koneksi lalu coba lagi.",
      );
    }
  };

  return (
    <Panel
      key={`${progress.step}-${progress.revision}`}
      progress={progress}
      busy={mutation.isPending}
      error={error}
      onCommand={handleCommand}
    />
  );
}
// #endregion

// #region STYLES
// #endregion
