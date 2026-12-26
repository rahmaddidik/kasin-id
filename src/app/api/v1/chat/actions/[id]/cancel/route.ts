import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { cancelChatAction } from "@/lib/chatActions";
import { getDatabase } from "@/lib/db";
import { cancelChatActionSchema } from "@/schemas/chat.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const body = await request.json().catch(() => ({}));
      const parsed = cancelChatActionSchema.safeParse(body ?? {});
      if (!parsed.success) {
        return chatResponse({ message: "Pembatalan draf tidak valid." }, 400);
      }
      const action = await cancelChatAction(
        getDatabase(),
        member,
        id,
        parsed.data.version,
      );
      return chatResponse({ status: "cancelled", action });
    },
    [id],
  );
}
