import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { confirmChatAction } from "@/lib/chatActions";
import { getDatabase } from "@/lib/db";
import { confirmChatActionSchema } from "@/schemas/chat.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const parsed = confirmChatActionSchema.safeParse(
        await request.json().catch(() => null),
      );
      if (!parsed.success) {
        return chatResponse({ message: "Konfirmasi draf tidak valid." }, 400);
      }
      const outcome = await confirmChatAction(
        getDatabase(),
        member,
        id,
        parsed.data.version,
      );
      if (outcome.status === "refreshed") {
        return chatResponse(
          {
            code: "DRAFT_REFRESHED",
            reason: outcome.reason,
            message: outcome.message,
            action: outcome.action,
          },
          409,
        );
      }
      if (outcome.status === "invalid") {
        return chatResponse(
          {
            code: "DRAFT_INVALID",
            message: outcome.message,
            action: outcome.action,
          },
          409,
        );
      }
      return chatResponse({
        status: outcome.status,
        idempotent: outcome.idempotent,
        action: outcome.action,
        sharedMessage: outcome.sharedMessage,
      });
    },
    [id],
  );
}
