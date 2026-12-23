import { z } from "zod";
import {
  AI_AUDIO_MIME_TYPES,
  AI_IMAGE_MIME_TYPES,
  AI_MAX_DRAFTS,
  AI_MAX_MEDIA_BYTES,
  AI_MAX_TEXT_LENGTH,
} from "@/constants/ai";

const mediaBase64Schema = z
  .string()
  .min(4)
  .max(Math.ceil(AI_MAX_MEDIA_BYTES / 3) * 4)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Data media tidak valid")
  .refine((value) => value.length % 4 === 0, "Data media tidak valid");
const blobPathnameSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => !value.includes(".."), "Referensi file tidak valid");
const dateTimeSchema = z.iso.datetime({ offset: true });

export const aiParseVoiceSchema = z
  .object({
    transcript: z.string().trim().max(AI_MAX_TEXT_LENGTH).optional(),
    audioBase64: mediaBase64Schema.optional(),
    blobPathname: blobPathnameSchema.optional(),
    mimeType: z.enum(AI_AUDIO_MIME_TYPES).optional(),
  })
  .refine(
    (data) => Boolean(data.transcript || data.audioBase64 || data.blobPathname),
    "Masukkan transkrip atau rekam suara.",
  )
  .refine(
    (data) => !(data.audioBase64 && data.blobPathname),
    "Sumber audio tidak valid.",
  )
  .refine(
    (data) =>
      Boolean(data.audioBase64 || data.blobPathname) === Boolean(data.mimeType),
    "Format audio tidak valid.",
  );

export type AiParseVoiceInput = z.infer<typeof aiParseVoiceSchema>;

export const aiParseReceiptDemoSchema = z.object({
  mode: z.enum(["receipt", "mutation"]).default("receipt"),
  imageBase64: mediaBase64Schema.optional(),
  blobPathname: blobPathnameSchema.optional(),
  mimeType: z.enum([...AI_IMAGE_MIME_TYPES, "application/pdf"]).optional(),
  textContent: z.string().trim().max(AI_MAX_TEXT_LENGTH).optional(),
  filename: z.string().trim().max(255).optional(),
});
export const aiParseReceiptSchema = aiParseReceiptDemoSchema
  .refine(
    (data) =>
      Boolean(
        data.imageBase64 ||
          data.blobPathname ||
          (data.mode === "mutation" && data.textContent),
      ),
    "Unggah struk atau mutasi terlebih dahulu.",
  )
  .refine(
    (data) => !(data.imageBase64 && data.blobPathname),
    "Sumber dokumen tidak valid.",
  )
  .refine(
    (data) =>
      Boolean(data.imageBase64 || data.blobPathname) === Boolean(data.mimeType),
    "Format dokumen tidak valid.",
  )
  .refine(
    (data) => data.mimeType !== "application/pdf" || data.mode === "mutation",
    "PDF digunakan untuk mutasi rekening.",
  );

export type AiParseReceiptInput = z.infer<typeof aiParseReceiptSchema>;

export const aiInsightsSchema = z.object({
  periodLabel: z.string().min(1),
  totalIncome: z.number().min(0),
  totalExpense: z.number().min(0),
  surplusPercent: z.number(),
  topCategoryLabel: z.string().min(1),
});

export type AiInsightsInput = z.infer<typeof aiInsightsSchema>;

export const transactionItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  qtyLabel: z.string().trim().min(1).max(32),
  amount: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

export type TransactionItem = z.infer<typeof transactionItemSchema>;

export const geminiParsedDraftSchema = z.object({
  title: z.string(),
  merchant: z.string(),
  amount: z.number(),
  type: z.enum(["expense", "income", "transfer"]),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
  subCategory: z.string(),
  accountId: z.string(),
  targetAccountId: z.string().optional(),
  occurredAt: z.string().optional(),
  confidence: z.number(),
  note: z.string().optional(),
  items: z
    .array(
      z.object({ name: z.string(), qtyLabel: z.string(), amount: z.number() }),
    )
    .optional(),
});

export type GeminiParsedDraft = z.infer<typeof geminiParsedDraftSchema>;

export const geminiParseResponseSchema = z.object({
  summary: z.string(),
  transcript: z.string().optional(),
  drafts: z.array(geminiParsedDraftSchema),
});

export type GeminiParseResponse = z.infer<typeof geminiParseResponseSchema>;

export const voiceInputFormSchema = z.object({
  transcript: z.string().trim().max(AI_MAX_TEXT_LENGTH),
});

export type VoiceInputFormData = z.infer<typeof voiceInputFormSchema>;

export const scanInputFormSchema = z.object({
  mode: z.enum(["receipt", "mutation"]),
  textContent: z.string().max(AI_MAX_TEXT_LENGTH),
});

export type ScanInputFormData = z.infer<typeof scanInputFormSchema>;

export const aiDraftReviewItemSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1, "Judul transaksi wajib diisi").max(200),
    merchant: z.string().trim().max(200),
    amount: z
      .number()
      .int()
      .min(1, "Nominal minimal Rp 1")
      .max(Number.MAX_SAFE_INTEGER),
    type: z.enum(["expense", "income", "transfer"]),
    categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
    subCategory: z.string().min(1, "Pilih sub-kategori").max(100),
    accountId: z.string().min(1, "Pilih rekening"),
    targetAccountId: z.string().optional(),
    source: z.enum(["voice_ai", "scan_ai"]),
    confidence: z.number().int().min(0).max(100),
    occurredAt: dateTimeSchema,
    displayDate: z.string().min(1),
    displayTime: z.string().min(1),
    note: z.string().max(2000).optional(),
    receiptFilename: z.string().max(255).optional(),
    items: z.array(transactionItemSchema).max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type !== "transfer") return;
    if (!data.targetAccountId) {
      ctx.addIssue({
        code: "custom",
        path: ["targetAccountId"],
        message: "Pilih rekening tujuan transfer",
      });
      return;
    }
    if (data.targetAccountId === data.accountId) {
      ctx.addIssue({
        code: "custom",
        path: ["targetAccountId"],
        message: "Rekening tujuan tidak boleh sama dengan rekening sumber",
      });
    }
  });

export const aiReviewFormSchema = z.object({
  drafts: z
    .array(aiDraftReviewItemSchema)
    .min(1, "Minimal 1 draft transaksi")
    .max(AI_MAX_DRAFTS),
});

export type AiReviewFormData = z.infer<typeof aiReviewFormSchema>;

export const aiBatchCreateSchema = aiReviewFormSchema.superRefine(
  ({ drafts }, ctx) => {
    const ids = new Set<string>();
    drafts.forEach((draft, index) => {
      if (!z.uuid().safeParse(draft.id).success || ids.has(draft.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["drafts", index, "id"],
          message: "Identitas draft tidak valid atau duplikat.",
        });
      }
      ids.add(draft.id);
    });
  },
);

export const dashboardInsightPeriodSchema = z.enum([
  "day",
  "week",
  "month",
  "year",
]);

export const dashboardInsightRequestSchema = z.strictObject({
  period: dashboardInsightPeriodSchema,
});

export const dashboardInsightSelectionSchema = z.object({
  candidateId: z.string().min(1),
  wording: z.enum(["first", "second"]),
});
