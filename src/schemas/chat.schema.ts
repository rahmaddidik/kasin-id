import { z } from "zod";
import { CHAT_LIMITS } from "@/constants/chat";
import {
  manualTransactionCreateSchema,
  transactionEditSchema,
} from "./transaction.schema";

export const chatIdSchema = z.string().uuid();
export const messageFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Tulis pesan terlebih dahulu.")
    .max(CHAT_LIMITS.maxMessageLength, "Pesan maksimal 2.000 karakter."),
});

export const sendMessageSchema = messageFormSchema.extend({
  id: chatIdSchema,
  replyToId: chatIdSchema.optional(),
  askAi: z.boolean().optional(),
  createPrivate: z.boolean().optional(),
});

export const createChatSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("family") }),
  z.object({
    kind: z.literal("private"),
    id: chatIdSchema,
    firstMessage: sendMessageSchema
      .omit({ replyToId: true, createPrivate: true })
      .optional(),
  }),
]);

export const chatMessageLinkSchema = z.object({
  label: z.string().min(1).max(80),
  href: z.string().min(1).max(160),
});

export const chatQuickReplySchema = z.object({
  label: z.string().min(1).max(60),
  prompt: z.string().min(1).max(160),
});

export const chatActionTypeSchema = z.enum([
  "transaction.create",
  "transaction.update",
  "transaction.delete",
]);

export const chatActionStatusSchema = z.enum([
  "pending",
  "confirmed",
  "cancelled",
  "superseded",
  "expired",
]);

export const chatActionResultMetadataSchema = z.object({
  actionId: chatIdSchema,
  actionType: chatActionTypeSchema,
  title: z.string(),
  amount: z.number(),
  transactionType: z.enum(["expense", "income", "transfer"]),
  accountName: z.string(),
  categoryLabel: z.string(),
  displayDate: z.string(),
  impactSummary: z.string(),
  entityId: chatIdSchema.nullable().optional(),
});

export const chatMessageMetadataSchema = z.object({
  links: z.array(chatMessageLinkSchema).max(4).optional(),
  dataFetchedAt: z.iso.datetime().optional(),
  expertise: z.array(z.string()).max(3).optional(),
  stopped: z.boolean().optional(),
  quickReplies: z.array(chatQuickReplySchema).max(6).optional(),
  actionResult: chatActionResultMetadataSchema.optional(),
});

export const chatActionDuplicateSchema = z.object({
  id: chatIdSchema,
  title: z.string(),
  amount: z.number(),
  accountName: z.string(),
  displayDate: z.string(),
});

export const chatActionDiffRowSchema = z.object({
  label: z.string(),
  before: z.string(),
  after: z.string(),
});

export const chatActionBalanceImpactSchema = z.object({
  accountId: chatIdSchema,
  accountName: z.string(),
  before: z.number(),
  after: z.number(),
  delta: z.number(),
  isOpeningAdjustment: z.boolean().optional(),
});

export const chatActionCreatePayloadSchema =
  manualTransactionCreateSchema.extend({
    title: z.string().trim().max(120).optional(),
  });

export const chatActionUpdatePayloadSchema = transactionEditSchema.extend({
  transactionId: chatIdSchema,
});

export const chatActionDeletePayloadSchema = z.object({
  transactionId: chatIdSchema,
});

export const chatActionPreviewSchema = z.object({
  heading: z.string(),
  amount: z.number(),
  transactionType: z.enum(["expense", "income", "transfer"]),
  title: z.string(),
  note: z.string().optional(),
  accountId: chatIdSchema,
  accountName: z.string(),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
  subCategory: z.string(),
  categoryLabel: z.string(),
  occurredAt: z.string(),
  displayDate: z.string(),
  impactSummary: z.string(),
  balanceImpacts: z.array(chatActionBalanceImpactSchema),
  changes: z.array(chatActionDiffRowSchema).optional(),
  duplicateCandidates: z.array(chatActionDuplicateSchema).optional(),
  isIncludedOpeningExpense: z.boolean().optional(),
  destructive: z.boolean(),
  confirmLabel: z.enum([
    "Simpan transaksi",
    "Simpan perubahan",
    "Hapus transaksi",
  ]),
});

export const chatActionResultSchema = z.object({
  entityId: chatIdSchema.nullable(),
  title: z.string(),
  amount: z.number(),
  transactionType: z.enum(["expense", "income", "transfer"]),
  accountName: z.string(),
  categoryLabel: z.string(),
  displayDate: z.string(),
  impactSummary: z.string(),
  linkHref: z.string().nullable(),
});

export const chatActionSchema = z.object({
  id: chatIdSchema,
  conversationId: chatIdSchema,
  sourceMessageId: chatIdSchema.nullable(),
  assistantMessageId: chatIdSchema.nullable(),
  actionType: chatActionTypeSchema,
  version: z.number().int().min(1),
  status: chatActionStatusSchema,
  expiresAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  confirmedAt: z.iso.datetime().nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  payload: z.union([
    chatActionCreatePayloadSchema,
    chatActionUpdatePayloadSchema,
    chatActionDeletePayloadSchema,
  ]),
  preview: chatActionPreviewSchema,
  result: chatActionResultSchema.nullable(),
});

export const confirmChatActionSchema = z.object({
  version: z.number().int().min(1),
});

export const cancelChatActionSchema = z.object({
  version: z.number().int().min(1).optional(),
});

export const reviseChatActionSchema = z.object({
  version: z.number().int().min(1),
  payload: z.union([
    chatActionCreatePayloadSchema,
    chatActionUpdatePayloadSchema,
  ]),
});

export const chatHistorySchema = z.object({
  privacyMasked: z.boolean(),
  hasMore: z.boolean(),
  items: z.array(
    z.object({
      id: chatIdSchema,
      title: z.string(),
      lastActivityAt: z.iso.datetime(),
    }),
  ),
});

export const chatRoomSchema = z.object({
  id: chatIdSchema,
  kind: z.enum(["family", "private"]),
  privacyMasked: z.boolean(),
  revision: z.string(),
  messages: z.array(
    z.object({
      id: chatIdSchema,
      sequence: z.string(),
      role: z.enum(["user", "assistant"]).default("user"),
      author: z.string(),
      mine: z.boolean(),
      body: z.string(),
      createdAt: z.iso.datetime(),
      metadata: chatMessageMetadataSchema.nullable().optional(),
      reply: z
        .object({
          id: chatIdSchema.optional(),
          author: z.string(),
          body: z.string(),
          role: z.enum(["user", "assistant"]).optional(),
        })
        .nullable(),
    }),
  ),
  hasOlder: z.boolean(),
  actions: z.array(chatActionSchema).default([]),
});

export const chatQuotaSchema = z.object({
  aiAvailable: z.boolean(),
  userUsed: z.number().int().min(0),
  userLimit: z.number().int().positive(),
  userRemaining: z.number().int().min(0),
  householdUsed: z.number().int().min(0),
  householdLimit: z.number().int().positive(),
  householdRemaining: z.number().int().min(0),
  resetsAt: z.iso.datetime(),
  timezone: z.string(),
  hasActiveRun: z.boolean(),
});

export const chatPageSchema = z.object({
  before: z
    .string()
    .regex(/^[1-9]\d{0,18}$/)
    .refine((value) => value.length < 19 || value <= "9223372036854775807")
    .optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const chatHistoryPageSchema = z.object({
  offset: z.coerce.number().int().min(0).max(2147483647).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export type ChatRoom = z.infer<typeof chatRoomSchema>;
export type CreateChat = z.infer<typeof createChatSchema>;
export type MessageForm = z.infer<typeof messageFormSchema>;
export type SendMessage = z.infer<typeof sendMessageSchema>;
export type ChatPage = z.infer<typeof chatPageSchema>;
export type ChatHistory = z.infer<typeof chatHistorySchema>;
export type ChatHistoryPage = z.infer<typeof chatHistoryPageSchema>;
export type ChatQuota = z.infer<typeof chatQuotaSchema>;
export type ChatMessageMetadata = z.infer<typeof chatMessageMetadataSchema>;
export type ChatMessageLink = z.infer<typeof chatMessageLinkSchema>;
export type ChatQuickReply = z.infer<typeof chatQuickReplySchema>;
export type ChatActionType = z.infer<typeof chatActionTypeSchema>;
export type ChatActionStatus = z.infer<typeof chatActionStatusSchema>;
export type ChatActionCreatePayload = z.infer<
  typeof chatActionCreatePayloadSchema
>;
export type ChatActionUpdatePayload = z.infer<
  typeof chatActionUpdatePayloadSchema
>;
export type ChatActionDeletePayload = z.infer<
  typeof chatActionDeletePayloadSchema
>;
export type ChatActionPreview = z.infer<typeof chatActionPreviewSchema>;
export type ChatActionResult = z.infer<typeof chatActionResultSchema>;
export type ChatAction = z.infer<typeof chatActionSchema>;
export type ConfirmChatAction = z.infer<typeof confirmChatActionSchema>;
export type CancelChatAction = z.infer<typeof cancelChatActionSchema>;
export type ReviseChatAction = z.infer<typeof reviseChatActionSchema>;
