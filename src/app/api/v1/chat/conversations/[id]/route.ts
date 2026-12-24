import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { deletePrivateChat, readChatRoom } from "@/lib/chatLedger";
import { getDatabase } from "@/lib/db";
import { chatPageSchema } from "@/schemas/chat.schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const page = chatPageSchema.safeParse(
        Object.fromEntries(new URL(request.url).searchParams),
      );
      if (!page.success)
        return chatResponse({ message: "Halaman pesan tidak valid." }, 400);
      return chatResponse(
        await readChatRoom(getDatabase(), member, id, page.data),
      );
    },
    [id],
  );
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      await deletePrivateChat(getDatabase(), member, id);
      return chatResponse({ deleted: true });
    },
    [id],
  );
}
