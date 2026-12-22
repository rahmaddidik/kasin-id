import type { AiParseResult } from "@/types/domain";

const STORAGE_KEY = "kasin.aiReviewResult.v1";

interface ScopedAiReviewResult {
  scope: string;
  result: AiParseResult;
}

let inMemoryResult: ScopedAiReviewResult | null = null;

export const setAiReviewResult = (
  result: AiParseResult,
  scope: string,
): void => {
  const entry: ScopedAiReviewResult = { scope, result };
  inMemoryResult = entry;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
    } catch {
      inMemoryResult = entry;
    }
  }
};

export const getAiReviewResult = (scope: string): AiParseResult | null => {
  if (
    inMemoryResult &&
    inMemoryResult.scope === scope &&
    inMemoryResult.result.drafts.length > 0
  ) {
    return inMemoryResult.result;
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ScopedAiReviewResult>;
        if (
          parsed.scope === scope &&
          parsed.result &&
          Array.isArray(parsed.result.drafts) &&
          parsed.result.drafts.length > 0
        ) {
          inMemoryResult = { scope, result: parsed.result };
          return parsed.result;
        }
      }
    } catch {
      return null;
    }
  }

  return null;
};

export const clearAiReviewResult = (): void => {
  inMemoryResult = null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      inMemoryResult = null;
    }
  }
};
