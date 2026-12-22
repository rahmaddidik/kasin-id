import { z } from "zod";

export const exportReportSchema = z.object({
  format: z.enum(["pdf", "csv", "whatsapp"]),
  includeSixMonthTrend: z.boolean(),
  includeAiRecommendation: z.boolean(),
});

export type ExportReportFormData = z.infer<typeof exportReportSchema>;
