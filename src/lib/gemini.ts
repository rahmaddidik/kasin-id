import {
  type AiParserContext,
  fallbackGenerateInsight,
  fallbackParseReceipt,
  fallbackParseVoice,
} from "@/lib/aiFallbackParser";
import { getGeminiClient, runGeminiExtraction } from "@/lib/geminiExtraction";
import type {
  AiInsightsInput,
  AiParseReceiptInput,
  AiParseVoiceInput,
} from "@/schemas/ai.schema";
import type { AiParseResult } from "@/types/domain";
import { getReferenceNow } from "@/utils/dateFormat";

interface ExtractionContext extends AiParserContext {
  demo?: boolean;
}

export async function parseVoiceWithGemini(
  input: AiParseVoiceInput,
  context: ExtractionContext,
): Promise<AiParseResult> {
  if (context.demo)
    return fallbackParseVoice(input, {
      ...context,
      now: context.now ?? getReferenceNow(),
    });
  const now = context.now ?? new Date();
  return runGeminiExtraction({
    promptText: input.audioBase64
      ? `Transkripsikan suara Bahasa Indonesia yang terlampir lalu ekstrak transaksi. Catatan tambahan pengguna: ${input.transcript ?? ""}`
      : `Ekstrak transaksi dari teks berikut: ${input.transcript ?? ""}`,
    inlineData:
      input.audioBase64 && input.mimeType
        ? {
            data: input.audioBase64,
            mimeType:
              input.mimeType === "audio/mp4" ? "audio/m4a" : input.mimeType,
          }
        : undefined,
    source: "voice_ai",
    accounts: context.accounts,
    now,
    fallbackTranscript: input.transcript,
  });
}

export async function parseReceiptWithGemini(
  input: AiParseReceiptInput,
  context: ExtractionContext,
): Promise<AiParseResult> {
  if (context.demo)
    return fallbackParseReceipt(input, {
      ...context,
      now: context.now ?? getReferenceNow(),
    });
  const now = context.now ?? new Date();
  const modePrompt =
    input.mode === "mutation"
      ? "Ekstrak daftar transaksi dari mutasi rekening, abaikan saldo dan nomor referensi sebagai nominal. Jangan duplikasikan baris."
      : "Ekstrak total pembayaran dari struk, merchant, tanggal, dan rincian item yang terlihat.";
  return runGeminiExtraction({
    promptText: `${modePrompt}
${input.textContent ?? ""}`,
    inlineData:
      input.imageBase64 && input.mimeType
        ? { data: input.imageBase64, mimeType: input.mimeType }
        : undefined,
    source: "scan_ai",
    accounts: context.accounts,
    now,
    filename: input.filename,
  });
}

export const generateInsightWithGemini = async (
  input: AiInsightsInput,
): Promise<{ insight: string; engine: "gemini" | "smart-local" }> => {
  const gemini = getGeminiClient();
  if (!gemini) {
    return {
      insight: fallbackGenerateInsight(input),
      engine: "smart-local",
    };
  }

  try {
    const prompt = [
      "Berikan 1 kalimat ringkas saran cashflow rumah tangga Indonesia (maks 28 kata, bahasa santai dan praktis).",
      `Periode: ${input.periodLabel}, Pemasukan: Rp${input.totalIncome}, Pengeluaran: Rp${input.totalExpense}, Surplus: ${input.surplusPercent}%, Kategori Terbesar: ${input.topCategoryLabel}.`,
    ].join(" ");

    const response = await gemini.client.models.generateContent({
      model: gemini.model,
      contents: prompt,
    });

    const insight = response.text?.trim();
    if (insight) {
      return { insight, engine: "gemini" };
    }
  } catch {
    return {
      insight: fallbackGenerateInsight(input),
      engine: "smart-local",
    };
  }

  return {
    insight: fallbackGenerateInsight(input),
    engine: "smart-local",
  };
};
