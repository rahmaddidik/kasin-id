import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { listChatHistory, openChat } from "@/lib/chatLedger";
import { getDatabase } from "@/lib/db";
import { chatHistoryPageSchema, createChatSchema } from "@/schemas/chat.schema";

export async function GET(request: Request) {
  return withChatAccess(async (member) => {
    const page = chatHistoryPageSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!page.success)
      return chatResponse({ message: "Halaman riwayat tidak valid." }, 400);
    return chatResponse(
      await listChatHistory(getDatabase(), member, page.data),
    );
  });
}

export async function POST(request: Request) {
  return withChatAccess(async (member) => {
    const input = createChatSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!input.success)
      return chatResponse({ message: "Pilihan ruang tidak valid." }, 400);
    return chatResponse({
      id: await openChat(getDatabase(), member, input.data),
    });
  });
}
