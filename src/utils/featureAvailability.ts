import { env } from "@/constants/env";
import type { WorkspaceMode } from "@/types/workspace";

export const FEATURE_UNAVAILABLE_CODE = "FEATURE_UNAVAILABLE" as const;

export class FeatureUnavailableError extends Error {
  readonly code = FEATURE_UNAVAILABLE_CODE;

  constructor(message = "Fitur ini belum tersedia untuk buku kas Google.") {
    super(message);
    this.name = "FeatureUnavailableError";
  }
}

export const isFeatureUnavailableError = (
  error: unknown,
): error is FeatureUnavailableError =>
  error instanceof FeatureUnavailableError ||
  (typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === FEATURE_UNAVAILABLE_CODE);

export const canUseMock = (mode: WorkspaceMode): boolean =>
  mode === "demo" && env.useMockApi;
