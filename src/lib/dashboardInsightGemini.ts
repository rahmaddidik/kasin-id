import { getGeminiClient } from "@/lib/geminiExtraction";
import { dashboardInsightSelectionSchema } from "@/schemas/ai.schema";
import type { DashboardInsightCandidate } from "@/types/dashboardInsight";

export function isDashboardInsightAiAvailable() {
  return Boolean(getGeminiClient());
}

export async function selectDashboardInsight(
  candidates: DashboardInsightCandidate[],
): Promise<{ candidate: DashboardInsightCandidate; insight: string } | null> {
  const gemini = getGeminiClient();
  if (!gemini) return null;
  const eligible = candidates.filter(
    (candidate) => candidate.priority >= candidates[0].priority - 10,
  );
  try {
    const response = await gemini.client.models.generateContent({
      model: gemini.model,
      contents: JSON.stringify(
        eligible.map(({ id, priority, messages }) => ({
          id,
          priority,
          messages,
        })),
      ),
      config: {
        systemInstruction:
          "Pilih satu saran keuangan rumah tangga Indonesia yang paling penting dan dapat ditindaklanjuti. Prioritaskan risiko cashflow dan budget. Pilih ID kandidat dan wording first atau second berdasarkan opsi yang tersedia. Jangan membuat angka, fakta, atau saran baru.",
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: "object",
          properties: {
            candidateId: {
              type: "string",
              enum: eligible.map((candidate) => candidate.id),
            },
            wording: { type: "string", enum: ["first", "second"] },
          },
          required: ["candidateId", "wording"],
        },
        maxOutputTokens: 256,
      },
    });
    const selection = dashboardInsightSelectionSchema.parse(
      JSON.parse(response.text ?? ""),
    );
    const candidate = eligible.find(
      (item) => item.id === selection.candidateId,
    );
    if (!candidate) return null;
    return {
      candidate,
      insight: candidate.messages[selection.wording === "first" ? 0 : 1],
    };
  } catch {
    return null;
  }
}
