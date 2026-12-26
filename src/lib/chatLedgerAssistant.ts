import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { CHAT_LIMITS } from "@/constants/chat";
import type { ChatDraftProposal } from "@/lib/chatActionHelpers";
import { persistDraftActionTx, recordActionAudit } from "@/lib/chatActions";
import type {
  ChatAction,
  ChatActionType,
  ChatMessageMetadata,
  ChatRoom,
} from "@/schemas/chat.schema";
import {
  type ChatContextMessage,
  type ChatMember,
  getRoomAccess,
  missingRoom,
  type RoomAccess,
  withChatWrite,
} from "./chatLedgerCore";
import { LedgerError } from "./ledgerErrors";

export async function loadChatContextMessages(
  client: PoolClient,
  room: RoomAccess,
  limit: number = CHAT_LIMITS.maxContextMessages,
): Promise<ChatContextMessage[]> {
  const { rows } = await client.query<{
    id: string;
    sequence: string;
    role: "user" | "assistant";
    author: string;
    body: string;
    replyToId: string | null;
    createdAt: Date;
  }>(
    `SELECT msg.id, msg.sequence::text, msg.sender_role AS role,
            COALESCE(u.fullname, 'Kasin AI') AS author,
            msg.body, msg.reply_to_id AS "replyToId", msg.created_at AS "createdAt"
     FROM chat_messages msg
     LEFT JOIN users u ON u.id = msg.author_user_id
     WHERE msg.conversation_id = $1
       AND msg.sequence > $2
       AND (msg.context_min_sequence = 0 OR msg.context_min_sequence > $2)
       AND NOT $3
     ORDER BY msg.sequence DESC
     LIMIT $4`,
    [room.id, room.visibleAfter, room.expired, limit],
  );
  return rows.reverse().map((row) => ({
    id: row.id,
    sequence: Number(row.sequence),
    role: row.role,
    author: row.author,
    body: row.body,
    replyToId: row.replyToId,
    createdAt: row.createdAt.toISOString(),
  }));
}

async function insertAssistantMessageTx(
  client: PoolClient,
  room: RoomAccess,
  params: {
    conversationId: string;
    sourceMessageId: string;
    trimmedBody: string;
    contextMinSequence: number;
    metadata?: ChatMessageMetadata | null;
  },
): Promise<ChatRoom["messages"][number]> {
  const {
    rows: [existing],
  } = await client.query<{
    id: string;
    sequence: string;
    body: string;
    createdAt: Date;
    metadata: ChatMessageMetadata | null;
    parentAuthor: string | null;
    parentBody: string | null;
    parentRole: "user" | "assistant" | null;
    parentId: string | null;
  }>(
    `SELECT msg.id, msg.sequence::text, msg.body, msg.created_at AS "createdAt", msg.metadata,
            parent.id AS "parentId",
            parent_user.fullname AS "parentAuthor", left(parent.body, 120) AS "parentBody",
            parent.sender_role AS "parentRole"
     FROM chat_messages msg
     LEFT JOIN chat_messages parent ON parent.conversation_id = msg.conversation_id
       AND parent.id = msg.reply_to_id
     LEFT JOIN users parent_user ON parent_user.id = parent.author_user_id
     WHERE msg.conversation_id = $1 AND msg.source_message_id = $2 AND msg.sender_role = 'assistant'`,
    [params.conversationId, params.sourceMessageId],
  );
  if (existing) {
    return {
      id: existing.id,
      sequence: existing.sequence,
      role: "assistant",
      author: "Kasin AI",
      mine: false,
      body: existing.body,
      createdAt: existing.createdAt.toISOString(),
      metadata: existing.metadata ?? undefined,
      reply: existing.parentBody
        ? {
            id: existing.parentId ?? undefined,
            author: existing.parentAuthor ?? "Kasin AI",
            body: existing.parentBody,
            role: existing.parentRole ?? "user",
          }
        : null,
    };
  }

  const {
    rows: [source],
  } = await client.query<{ body: string; author: string }>(
    `SELECT msg.body, COALESCE(u.fullname, 'Pengguna') AS author
     FROM chat_messages msg
     LEFT JOIN users u ON u.id = msg.author_user_id
     WHERE msg.conversation_id = $1 AND msg.id = $2 AND msg.sequence > $3`,
    [params.conversationId, params.sourceMessageId, room.visibleAfter],
  );
  if (!source) {
    throw new LedgerError(409, "Pesan asal sudah dihapus.");
  }

  const assistantId = randomUUID();
  const {
    rows: [updated],
  } = await client.query<{ revision: string }>(
    "UPDATE chat_conversations SET revision = revision + 1, last_activity_at = clock_timestamp() WHERE id = $1 RETURNING revision",
    [params.conversationId],
  );
  const {
    rows: [inserted],
  } = await client.query<{ createdAt: Date }>(
    `INSERT INTO chat_messages (
       conversation_id, id, sequence, sender_role, author_user_id, body,
       reply_to_id, source_message_id, context_min_sequence, metadata
     )
     VALUES ($1, $2, $3, 'assistant', NULL, $4, $5, $5, $6, $7::jsonb)
     RETURNING created_at AS "createdAt"`,
    [
      params.conversationId,
      assistantId,
      updated.revision,
      params.trimmedBody,
      params.sourceMessageId,
      Math.max(0, Math.trunc(params.contextMinSequence)),
      params.metadata ? JSON.stringify(params.metadata) : null,
    ],
  );

  return {
    id: assistantId,
    sequence: updated.revision,
    role: "assistant",
    author: "Kasin AI",
    mine: false,
    body: params.trimmedBody,
    createdAt: inserted.createdAt.toISOString(),
    metadata: params.metadata ?? undefined,
    reply: {
      id: params.sourceMessageId,
      author: source.author,
      body: source.body.slice(0, 120),
      role: "user",
    },
  };
}

export async function saveAssistantMessage(
  pool: Pool,
  member: ChatMember,
  params: {
    conversationId: string;
    sourceMessageId: string;
    body: string;
    contextMinSequence: number;
    metadata?: ChatMessageMetadata | null;
  },
): Promise<ChatRoom["messages"][number]> {
  const trimmed = params.body.trim().slice(0, CHAT_LIMITS.maxAssistantLength);
  if (!trimmed) {
    throw new LedgerError(422, "Jawaban AI kosong.");
  }
  return withChatWrite(pool, member, async (client, masked) => {
    if (masked) {
      throw new LedgerError(
        409,
        "Mode privasi aktif. Jawaban AI tidak dapat disimpan.",
      );
    }
    const room = await getRoomAccess(
      client,
      member,
      params.conversationId,
      true,
    );
    return insertAssistantMessageTx(client, room, {
      conversationId: params.conversationId,
      sourceMessageId: params.sourceMessageId,
      trimmedBody: trimmed,
      contextMinSequence: params.contextMinSequence,
      metadata: params.metadata,
    });
  });
}

export async function completeChatAiRun(
  pool: Pool,
  member: ChatMember,
  params: {
    runId: string;
    conversationId: string;
    sourceMessageId: string;
    body: string;
    contextMinSequence: number;
    metadata?: ChatMessageMetadata | null;
    stopped: boolean;
    model?: string | null;
    primaryExpertise?: string | null;
    toolCallsCount?: number;
    modelCallsCount?: number;
    inputTokens?: number;
    outputTokens?: number;
    estimatedCostUsd?: number;
    latencyMs?: number;
    clarificationRequested?: boolean;
    draftProposal?: ChatDraftProposal | null;
  },
): Promise<{
  finalStatus: "running" | "completed" | "stopped" | "failed";
  savedMessage: ChatRoom["messages"][number] | null;
  savedAction: ChatAction | null;
  errorCode?: "EMPTY_RESPONSE" | "PRIVACY_MASKED";
}> {
  return withChatWrite(pool, member, async (client, masked) => {
    const {
      rows: [run],
    } = await client.query<{
      status: "running" | "completed" | "stopped" | "failed";
    }>("SELECT status FROM chat_ai_runs WHERE id = $1 FOR UPDATE", [
      params.runId,
    ]);
    if (!run || run.status !== "running") {
      return {
        finalStatus: run?.status ?? "stopped",
        savedMessage: null,
        savedAction: null,
      };
    }

    const trimmed = params.body.trim().slice(0, CHAT_LIMITS.maxAssistantLength);
    if (!params.stopped && (!trimmed || masked)) {
      const failureCode = masked ? "PRIVACY_MASKED" : "EMPTY_RESPONSE";
      await client.query(
        `UPDATE chat_ai_runs
         SET status = 'failed',
             assistant_message_id = NULL,
             model = $2,
             primary_expertise = $3,
             tool_calls_count = $4,
             model_calls_count = $5,
             input_tokens = $6,
             output_tokens = $7,
             estimated_cost_usd = $8,
             latency_ms = $9,
             clarification_requested = $10,
             error_code = $11,
             finished_at = now()
         WHERE id = $1 AND status = 'running'`,
        [
          params.runId,
          params.model ?? null,
          params.primaryExpertise ?? null,
          params.toolCallsCount ?? 0,
          params.modelCallsCount ?? 0,
          params.inputTokens ?? 0,
          params.outputTokens ?? 0,
          params.estimatedCostUsd ?? 0,
          params.latencyMs ?? null,
          params.clarificationRequested ?? false,
          failureCode,
        ],
      );
      return {
        finalStatus: "failed",
        savedMessage: null,
        savedAction: null,
        errorCode: failureCode,
      };
    }

    const nextStatus = params.stopped ? "stopped" : "completed";
    let savedMessage: ChatRoom["messages"][number] | null = null;
    let savedAction: ChatAction | null = null;

    if (!params.stopped && trimmed) {
      const room = await getRoomAccess(
        client,
        member,
        params.conversationId,
        true,
      );
      savedMessage = await insertAssistantMessageTx(client, room, {
        conversationId: params.conversationId,
        sourceMessageId: params.sourceMessageId,
        trimmedBody: trimmed,
        contextMinSequence: params.contextMinSequence,
        metadata: params.metadata,
      });
      if (params.draftProposal) {
        savedAction = await persistDraftActionTx(client, member, {
          conversationId: params.conversationId,
          sourceMessageId: params.sourceMessageId,
          assistantMessageId: savedMessage.id,
          proposal: params.draftProposal,
        });
      }
    }

    await client.query(
      `UPDATE chat_ai_runs
       SET status = $2,
           assistant_message_id = $3,
           model = $4,
           primary_expertise = $5,
           tool_calls_count = $6,
           model_calls_count = $7,
           input_tokens = $8,
           output_tokens = $9,
           estimated_cost_usd = $10,
           latency_ms = $11,
           clarification_requested = $12,
           error_code = NULL,
           finished_at = now()
       WHERE id = $1 AND status = 'running'`,
      [
        params.runId,
        nextStatus,
        savedMessage?.id ?? null,
        params.model ?? null,
        params.primaryExpertise ?? null,
        params.toolCallsCount ?? 0,
        params.modelCallsCount ?? 0,
        params.inputTokens ?? 0,
        params.outputTokens ?? 0,
        params.estimatedCostUsd ?? 0,
        params.latencyMs ?? null,
        params.clarificationRequested ?? false,
      ],
    );

    return {
      finalStatus: nextStatus,
      savedMessage,
      savedAction,
    };
  });
}

export async function deleteChatMessage(
  pool: Pool,
  member: ChatMember,
  id: string,
  messageId: string,
) {
  await withChatWrite(pool, member, async (client) => {
    const room = await getRoomAccess(client, member, id, true);
    if (room.expired) throw new LedgerError(404, "Pesan tidak ditemukan.");
    const { rows: pendingActions } = await client.query<{
      id: string;
      action_type: ChatActionType;
      version: number;
    }>(
      `UPDATE chat_actions
       SET status = 'cancelled', cancelled_at = now(), updated_at = now()
       WHERE conversation_id = $1
         AND household_id = $2
         AND requester_user_id = $3
         AND source_message_id = $4
         AND status = 'pending'
       RETURNING id, action_type, version`,
      [id, member.householdId, member.userId, messageId],
    );
    for (const cancelled of pendingActions) {
      await recordActionAudit(client, {
        householdId: member.householdId,
        actionId: cancelled.id,
        conversationKey: id,
        actorUserId: member.userId,
        actionType: cancelled.action_type,
        version: cancelled.version,
        outcome: "cancelled",
      });
    }
    const deleted = await client.query(
      `DELETE FROM chat_messages
       WHERE conversation_id = $1 AND id = $2 AND sender_role = 'user'
         AND author_user_id = $3 AND sequence > $4`,
      [id, messageId, member.userId, room.visibleAfter],
    );
    if (!deleted.rowCount) throw new LedgerError(404, "Pesan tidak ditemukan.");
    await client.query(
      "UPDATE chat_conversations SET revision = revision + 1 WHERE id = $1",
      [id],
    );
  });
}

export async function deletePrivateChat(
  pool: Pool,
  member: ChatMember,
  id: string,
) {
  await withChatWrite(pool, member, async (client) => {
    const { rows: pendingActions } = await client.query<{
      id: string;
      action_type: ChatActionType;
      version: number;
    }>(
      `SELECT id, action_type, version
       FROM chat_actions
       WHERE conversation_id = $1
         AND household_id = $2
         AND requester_user_id = $3
         AND status = 'pending'`,
      [id, member.householdId, member.userId],
    );
    const result = await client.query(
      "DELETE FROM chat_conversations WHERE id = $1 AND household_id = $2 AND owner_user_id = $3",
      [id, member.householdId, member.userId],
    );
    if (!result.rowCount) throw missingRoom();
    for (const cancelled of pendingActions) {
      await recordActionAudit(client, {
        householdId: member.householdId,
        actionId: cancelled.id,
        conversationKey: id,
        actorUserId: member.userId,
        actionType: cancelled.action_type,
        version: cancelled.version,
        outcome: "cancelled",
      });
    }
  });
}
