import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { isChatAiAvailable } from "@/lib/chatAi";
import { readChatQuota } from "@/lib/chatQuota";
import { getDatabase } from "@/lib/db";

export async function GET() {
  return withChatAccess(async (member) =>
    chatResponse(
      await readChatQuota(getDatabase(), member, isChatAiAvailable()),
    ),
  );
}
