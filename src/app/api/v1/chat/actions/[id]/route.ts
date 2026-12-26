import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { readChatActionById, reviseChatAction } from "@/lib/chatActions";
import { getDatabase } from "@/lib/db";
import { reviseChatActionSchema } from "@/schemas/chat.schema";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const action = await readChatActionById(getDatabase(), member, id);
      return chatResponse({ action });
    },
    [id],
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const parsed = reviseChatActionSchema.safeParse(
        await request.json().catch(() => null),
      );
      if (!parsed.success) {
        return chatResponse(
          {
            message:
              parsed.error.issues[0]?.message ?? "Perubahan draf tidak valid.",
          },
          400,
        );
      }
      const action = await reviseChatAction(
        getDatabase(),
        member,
        id,
        parsed.data.version,
        parsed.data.payload,
      );
      return chatResponse({ action });
    },
    [id],
  );
}
