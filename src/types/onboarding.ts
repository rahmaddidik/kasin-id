import type {
  OnboardingDraft,
  OnboardingStep,
} from "@/schemas/onboarding.schema";

export interface OnboardingProgress {
  step: OnboardingStep;
  revision: number;
  draft: OnboardingDraft;
  timezone: string;
}

export type OnboardingResult =
  | { status: "completed" }
  | { status: "saved"; progress: OnboardingProgress }
  | { status: "conflict"; progress: OnboardingProgress }
  | { status: "redirect" }
  | { status: "error"; message: string };
