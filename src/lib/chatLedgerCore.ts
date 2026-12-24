import type { Pool, PoolClient } from "pg";
import type { ChatRoom } from "@/schemas/chat.schema";
import { LedgerError } from "./ledgerErrors";

export interface ChatMember {
  householdId: string;
  userId: string;
  role: "owner" | "member";
}

export interface RoomAccess {
  id: string;
  kind: ChatRoom["kind"];
  privacyMasked: boolean;
  revision: string;
  visibleAfter: string;
  expired: boolean;
}

export interface ChatContextMessage {
  id: string;
  sequence: number;
  role: "user" | "assistant";
  author: string;
  body: string;
  replyToId: string | null;
  createdAt: string;
}

export const missingRoom = () =>
  new LedgerError(404, "Percakapan tidak ditemukan.");
export const maskedText = "Pesan disembunyikan dalam mode privasi.";

export function shouldTriggerAi(
  kind: "family" | "private",
  body: string,
  askAi: boolean | undefined,
  replyToRole: "user" | "assistant" | null,
): boolean {
  if (kind === "private") return true;
  if (askAi) return true;
  if (replyToRole === "assistant") return true;
  return /(?:^|[\s(])@ai\b/i.test(body);
}

export async function withChatWrite<T>(
  pool: Pool,
  member: ChatMember,
  action: (client: PoolClient, masked: boolean) => Promise<T>,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [access],
    } = await client.query<{ privacy_masked: boolean }>(
      `SELECT u.privacy_masked FROM household_members m JOIN users u ON u.id = m.user_id
       WHERE m.household_id = $1 AND m.user_id = $2 AND m.role = $3 FOR SHARE OF m, u`,
      [member.householdId, member.userId, member.role],
    );
    if (!access) throw new LedgerError(403, "Akses buku kas telah berubah.");
    const result = await action(client, access.privacy_masked);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function getRoomAccess(
  db: Pool | PoolClient,
  member: ChatMember,
  id: string,
  lock = false,
) {
  const {
    rows: [room],
  } = await db.query<RoomAccess>(
    `SELECT c.id, CASE WHEN c.owner_user_id IS NULL THEN 'family' ELSE 'private' END AS kind,
            c.revision::text, u.privacy_masked AS "privacyMasked",
            CASE WHEN c.owner_user_id IS NULL THEN m.chat_visible_after ELSE 0 END::text AS "visibleAfter",
            c.last_activity_at <= now() - interval '30 days' AS expired
     FROM chat_conversations c
     JOIN household_members m ON m.household_id = c.household_id
     JOIN users u ON u.id = m.user_id
     WHERE c.id = $1 AND c.household_id = $2 AND m.user_id = $3 AND m.role = $4
       AND (c.owner_user_id IS NULL OR c.owner_user_id = m.user_id)
     ${lock ? "FOR UPDATE OF c" : ""}`,
    [id, member.householdId, member.userId, member.role],
  );
  if (!room || (room.kind === "private" && room.expired)) throw missingRoom();
  return room;
}
