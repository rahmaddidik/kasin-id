import type {
  AiInsightsInput,
  AiParseReceiptInput,
  AiParseVoiceInput,
} from "@/schemas/ai.schema";
import type { AiParseResult } from "@/types/domain";
import { apiClient } from "./apiClient";

export const aiService = {
  parseVoice: async (payload: AiParseVoiceInput): Promise<AiParseResult> => {
    const response = await apiClient.post<AiParseResult>(
      "/api/v1/ai/parse-voice",
      payload,
      { baseURL: "/", timeout: 75_000 },
    );
    return response.data;
  },

  parseReceipt: async (
    payload: AiParseReceiptInput,
  ): Promise<AiParseResult> => {
    const response = await apiClient.post<AiParseResult>(
      "/api/v1/ai/parse-receipt",
      payload,
      { baseURL: "/", timeout: 75_000 },
    );
    return response.data;
  },

  getInsights: async (
    payload: AiInsightsInput,
  ): Promise<{ insight: string; engine: "gemini" | "smart-local" }> => {
    const response = await apiClient.post<{
      insight: string;
      engine: "gemini" | "smart-local";
    }>("/ai/insights", payload);
    return response.data;
  },
};
