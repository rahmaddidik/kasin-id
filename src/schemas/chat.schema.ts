import { z } from "zod";
import { CHAT_LIMITS } from "@/constants/chat";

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

export const chatMessageMetadataSchema = z.object({
  links: z.array(chatMessageLinkSchema).max(4).optional(),
  dataFetchedAt: z.iso.datetime().optional(),
  expertise: z.array(z.string()).max(3).optional(),
  stopped: z.boolean().optional(),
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
