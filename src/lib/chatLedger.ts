import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import type {
  ChatHistory,
  ChatHistoryPage,
  ChatPage,
  ChatRoom,
  CreateChat,
  SendMessage,
} from "@/schemas/chat.schema";
import { listUserChatActions } from "./chatActionLifecycle";
import {
  completeChatAiRun,
  deleteChatMessage,
  deletePrivateChat,
  loadChatContextMessages,
  saveAssistantMessage,
} from "./chatLedgerAssistant";
import {
  type ChatContextMessage,
  type ChatMember,
  getRoomAccess,
  maskedText,
  missingRoom,
  type RoomAccess,
  shouldTriggerAi,
  withChatWrite,
} from "./chatLedgerCore";
import { LedgerError } from "./ledgerErrors";

export {
  type ChatContextMessage,
  type ChatMember,
  completeChatAiRun,
  deleteChatMessage,
  deletePrivateChat,
  getRoomAccess,
  loadChatContextMessages,
  type RoomAccess,
  saveAssistantMessage,
  shouldTriggerAi,
  withChatWrite,
};

export async function readChatRevision(
  pool: Pool,
  member: ChatMember,
  id: string,
) {
  const room = await getRoomAccess(pool, member, id);
  const {
    rows: [actionSig],
  } = await pool.query<{ sig: string }>(
    `SELECT COALESCE(MAX(EXTRACT(EPOCH FROM updated_at))::bigint, 0)::text || ':' || COUNT(*)::text AS sig
     FROM chat_actions
     WHERE conversation_id = $1 AND requester_user_id = $2`,
    [id, member.userId],
  );
  return [
    room.revision,
    room.privacyMasked ? 1 : 0,
    room.visibleAfter,
    room.expired ? 1 : 0,
    actionSig?.sig ?? "0:0",
  ].join("-");
}

export async function listChatHistory(
  pool: Pool,
  member: ChatMember,
  page: ChatHistoryPage,
): Promise<ChatHistory> {
  const { rows } = await pool.query<{
    privacyMasked: boolean;
    id: string | null;
    title: string | null;
    lastActivityAt: Date | null;
  }>(
    `WITH member_access AS (
       SELECT m.household_id, m.user_id, u.privacy_masked
       FROM household_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.household_id = $1 AND m.user_id = $2 AND m.role = $3
     ),
     paged AS (
       SELECT c.id, c.last_activity_at AS "lastActivityAt",
              CASE WHEN ma.privacy_masked THEN 'Chat pribadi'
                ELSE (SELECT left(body, 80) FROM chat_messages
                   WHERE conversation_id = c.id ORDER BY sequence LIMIT 1) END AS title
       FROM member_access ma
       JOIN chat_conversations c ON c.household_id = ma.household_id AND c.owner_user_id = ma.user_id
         AND c.last_activity_at > now() - interval '30 days'
         AND EXISTS (SELECT 1 FROM chat_messages WHERE conversation_id = c.id)
       ORDER BY c.last_activity_at DESC, c.id LIMIT $4 OFFSET $5
     )
     SELECT ma.privacy_masked AS "privacyMasked", p.id, p.title, p."lastActivityAt"
     FROM member_access ma
     LEFT JOIN paged p ON true
     ORDER BY p."lastActivityAt" DESC, p.id`,
    [
      member.householdId,
      member.userId,
      member.role,
      page.limit + 1,
      page.offset,
    ],
  );
  if (!rows.length) throw new LedgerError(403, "Akses buku kas telah berubah.");
  return {
    privacyMasked: rows[0].privacyMasked,
    hasMore: rows.length > page.limit,
    items: rows
      .slice(0, page.limit)
      .flatMap(({ id, title, lastActivityAt }) =>
        id && title !== null && lastActivityAt
          ? [{ id, title, lastActivityAt: lastActivityAt.toISOString() }]
          : [],
      ),
  };
}

export async function openChat(
  pool: Pool,
  member: ChatMember,
  input: CreateChat,
) {
  return withChatWrite(pool, member, async (client, masked) => {
    if (input.kind === "family") {
      await client.query(
        "SELECT id FROM households WHERE id = $1 FOR NO KEY UPDATE",
        [member.householdId],
      );
      const {
        rows: [room],
      } = await client.query<{ id: string }>(
        `INSERT INTO chat_conversations (id, household_id) VALUES ($1, $2)
         ON CONFLICT (household_id) WHERE owner_user_id IS NULL
         DO UPDATE SET household_id = EXCLUDED.household_id RETURNING id`,
        [randomUUID(), member.householdId],
      );
      return room.id;
    }
    await client.query(
      `INSERT INTO chat_conversations (id, household_id, owner_user_id) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO NOTHING`,
      [input.id, member.householdId, member.userId],
    );
    const room = await getRoomAccess(client, member, input.id, true);
    if (room.kind !== "private") throw missingRoom();
    if (input.firstMessage)
      await insertMessage(client, member, room, input.firstMessage, masked);
    return room.id;
  });
}

export async function readChatRoom(
  pool: Pool,
  member: ChatMember,
  id: string,
  page: ChatPage,
): Promise<ChatRoom> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const room = await getRoomAccess(client, member, id);
    const { rows } = await client.query<ChatRoom["messages"][number]>(
      `SELECT msg.id, msg.sequence::text, msg.sender_role AS role,
              COALESCE(u.fullname, 'Kasin AI') AS author,
              COALESCE(msg.author_user_id = $2, false) AS mine,
              CASE WHEN $3 THEN $4 ELSE msg.body END AS body,
              msg.created_at AS "createdAt",
              CASE WHEN $3 THEN NULL ELSE msg.metadata END AS metadata,
              CASE WHEN parent.id IS NOT NULL THEN json_build_object(
                'id', parent.id,
                'author', COALESCE(parent_user.fullname, 'Kasin AI'),
                'body', CASE WHEN $3 THEN $4 ELSE left(parent.body, 120) END,
                'role', parent.sender_role
              ) END AS reply
       FROM chat_messages msg
       LEFT JOIN users u ON u.id = msg.author_user_id
       LEFT JOIN chat_messages parent ON parent.conversation_id = msg.conversation_id
         AND parent.id = msg.reply_to_id
         AND parent.sequence > $5
         AND (parent.context_min_sequence = 0 OR parent.context_min_sequence > $5)
       LEFT JOIN users parent_user ON parent_user.id = parent.author_user_id
       WHERE msg.conversation_id = $1
         AND msg.sequence > $5
         AND (msg.context_min_sequence = 0 OR msg.context_min_sequence > $5)
         AND ($6::bigint IS NULL OR msg.sequence < $6)
         AND NOT $7
       ORDER BY msg.sequence DESC LIMIT $8`,
      [
        id,
        member.userId,
        room.privacyMasked,
        maskedText,
        room.visibleAfter,
        page.before ?? null,
        room.expired,
        page.limit + 1,
      ],
    );
    const actions = await listUserChatActions(
      client,
      member,
      id,
      room.visibleAfter,
      room.privacyMasked,
    );
    await client.query("COMMIT");
    return {
      id,
      kind: room.kind,
      privacyMasked: room.privacyMasked,
      revision: room.revision,
      messages: rows
        .slice(0, page.limit)
        .reverse()
        .map((msg) => ({
          ...msg,
          createdAt: new Date(msg.createdAt).toISOString(),
        })),
      hasOlder: rows.length > page.limit,
      actions,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function readChatMessageById(
  pool: Pool,
  member: ChatMember,
  conversationId: string,
  messageId: string,
): Promise<ChatRoom["messages"][number] | null> {
  const room = await getRoomAccess(pool, member, conversationId);
  const {
    rows: [msg],
  } = await pool.query<ChatRoom["messages"][number]>(
    `SELECT msg.id, msg.sequence::text, msg.sender_role AS role,
            COALESCE(u.fullname, 'Kasin AI') AS author,
            COALESCE(msg.author_user_id = $3, false) AS mine,
            CASE WHEN $4 THEN $5 ELSE msg.body END AS body,
            msg.created_at AS "createdAt",
            CASE WHEN $4 THEN NULL ELSE msg.metadata END AS metadata,
            CASE WHEN parent.id IS NOT NULL THEN json_build_object(
              'id', parent.id,
              'author', COALESCE(parent_user.fullname, 'Kasin AI'),
              'body', CASE WHEN $4 THEN $5 ELSE left(parent.body, 120) END,
              'role', parent.sender_role
            ) END AS reply
     FROM chat_messages msg
     LEFT JOIN users u ON u.id = msg.author_user_id
     LEFT JOIN chat_messages parent ON parent.conversation_id = msg.conversation_id
       AND parent.id = msg.reply_to_id
       AND parent.sequence > $6
       AND (parent.context_min_sequence = 0 OR parent.context_min_sequence > $6)
     LEFT JOIN users parent_user ON parent_user.id = parent.author_user_id
     WHERE msg.conversation_id = $1
       AND msg.id = $2
       AND msg.sequence > $6
       AND (msg.context_min_sequence = 0 OR msg.context_min_sequence > $6)
       AND NOT $7`,
    [
      conversationId,
      messageId,
      member.userId,
      room.privacyMasked,
      maskedText,
      room.visibleAfter,
      room.expired,
    ],
  );
  if (!msg) return null;
  return {
    ...msg,
    createdAt: new Date(msg.createdAt).toISOString(),
  };
}

export async function sendChatMessage(
  pool: Pool,
  member: ChatMember,
  id: string,
  input: SendMessage,
) {
  return withChatWrite(pool, member, async (client, masked) => {
    const room = await getRoomAccess(client, member, id, true);
    return insertMessage(client, member, room, input, masked);
  });
}

export async function insertMessage(
  client: PoolClient,
  member: ChatMember,
  room: RoomAccess,
  input: SendMessage,
  masked: boolean,
) {
  const { id } = room;
  if (masked)
    throw new LedgerError(
      409,
      "Tampilkan nominal di pengaturan akun sebelum mengirim pesan.",
    );
  if (room.expired)
    await client.query("DELETE FROM chat_messages WHERE conversation_id = $1", [
      id,
    ]);
  const {
    rows: [previous],
  } = await client.query<{
    mine: boolean;
    body: string;
    replyToId: string | null;
  }>(
    'SELECT COALESCE(author_user_id = $3, false) AS mine, body, reply_to_id AS "replyToId" FROM chat_messages WHERE conversation_id = $1 AND id = $2',
    [id, input.id, member.userId],
  );
  if (previous) {
    if (
      !previous.mine ||
      previous.body !== input.body ||
      previous.replyToId !== (input.replyToId ?? null)
    )
      throw new LedgerError(409, "ID pesan sudah digunakan.");
    return input.id;
  }
  if (input.replyToId) {
    const reply = await client.query(
      `SELECT 1 FROM chat_messages
       WHERE conversation_id = $1 AND id = $2 AND sequence > $3
         AND (context_min_sequence = 0 OR context_min_sequence > $3)`,
      [id, input.replyToId, room.visibleAfter],
    );
    if (!reply.rowCount)
      throw new LedgerError(409, "Pesan yang dibalas sudah tidak tersedia.");
  }
  const {
    rows: [updated],
  } = await client.query<{ revision: string }>(
    "UPDATE chat_conversations SET revision = revision + 1, last_activity_at = clock_timestamp() WHERE id = $1 RETURNING revision",
    [id],
  );
  await client.query(
    `INSERT INTO chat_messages (conversation_id, id, sequence, sender_role, author_user_id, body, reply_to_id)
       VALUES ($1, $2, $3, 'user', $4, $5, $6)`,
    [
      id,
      input.id,
      updated.revision,
      member.userId,
      input.body,
      input.replyToId ?? null,
    ],
  );
  return input.id;
}
