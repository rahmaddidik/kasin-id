import "server-only";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { chatIdSchema } from "@/schemas/chat.schema";

export const chatEnabled =
  process.env.KASIN_CHAT_ENABLED === "true" ||
  (process.env.NODE_ENV === "development" &&
    process.env.KASIN_CHAT_ENABLED !== "false");

export const chatResponse = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function withChatAccess(
  action: (member: {
    householdId: string;
    userId: string;
    role: "owner" | "member";
  }) => Promise<Response>,
  ids: string[] = [],
  expectedIdentity?: string | null,
) {
  if (!chatEnabled)
    return chatResponse({ message: "Chat belum tersedia." }, 404);
  const resolved = await resolveHomeApiEntry(expectedIdentity);
  if (!resolved.ok) return resolved.response;
  if (!ids.every((id) => chatIdSchema.safeParse(id).success))
    return chatResponse({ message: "Percakapan tidak ditemukan." }, 404);
  try {
    return await action(resolved.entry);
  } catch (error) {
    const response = handleLedgerError(
      error,
      "Chat belum bisa dimuat. Silakan coba lagi.",
    );
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
}
