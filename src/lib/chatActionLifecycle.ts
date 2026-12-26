import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import {
  type ChatActionRow,
  type ChatDraftProposal,
  mapChatActionRow,
  nextDraftExpiry,
  recordActionAudit,
} from "@/lib/chatActionHelpers";
import {
  buildCreateTransactionDraftProposal,
  buildUpdateTransactionDraftProposal,
} from "@/lib/chatActionPreview";
import {
  type ChatMember,
  getRoomAccess,
  withChatWrite,
} from "@/lib/chatLedgerCore";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  ChatAction,
  ChatActionCreatePayload,
  ChatActionUpdatePayload,
} from "@/schemas/chat.schema";

export async function persistDraftActionTx(
  client: PoolClient,
  member: ChatMember,
  params: {
    conversationId: string;
    sourceMessageId: string;
    assistantMessageId: string;
    proposal: ChatDraftProposal;
    now?: Date;
  },
): Promise<ChatAction> {
  const now = params.now ?? new Date();
  const {
    rows: [existing],
  } = await client.query<{ id: string; version: number }>(
    `SELECT id, version
     FROM chat_actions
     WHERE conversation_id = $1
       AND requester_user_id = $2
       AND status = 'pending'
     FOR UPDATE`,
    [params.conversationId, member.userId],
  );

  const nextVersion = existing ? existing.version + 1 : 1;
  if (existing) {
    await client.query(
      `UPDATE chat_actions
       SET status = 'superseded', updated_at = $2
       WHERE id = $1`,
      [existing.id, now],
    );
  }

  const actionId = randomUUID();
  const expiresAt = nextDraftExpiry(now);
  const {
    rows: [inserted],
  } = await client.query<ChatActionRow>(
    `INSERT INTO chat_actions (
       id, household_id, conversation_id, requester_user_id,
       source_message_id, assistant_message_id, action_type, version,
       status, payload, preview, snapshot, expires_at, created_at, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9::jsonb, $10::jsonb, $11::jsonb, $12, $13, $13)
     RETURNING *`,
    [
      actionId,
      member.householdId,
      params.conversationId,
      member.userId,
      params.sourceMessageId,
      params.assistantMessageId,
      params.proposal.actionType,
      nextVersion,
      JSON.stringify(params.proposal.payload),
      JSON.stringify(params.proposal.preview),
      JSON.stringify(params.proposal.snapshot),
      expiresAt,
      now,
    ],
  );

  await recordActionAudit(client, {
    householdId: member.householdId,
    actionId,
    conversationKey: params.conversationId,
    actorUserId: member.userId,
    actionType: params.proposal.actionType,
    version: nextVersion,
    outcome: existing ? "revised" : "drafted",
  });

  return mapChatActionRow(inserted);
}

export async function listUserChatActions(
  db: Pool | PoolClient,
  member: ChatMember,
  conversationId: string,
  visibleAfter: string,
  privacyMasked: boolean,
): Promise<ChatAction[]> {
  if (privacyMasked) return [];
  const { rows } = await db.query<ChatActionRow>(
    `SELECT a.*
     FROM chat_actions a
     LEFT JOIN chat_messages msg
       ON msg.conversation_id = a.conversation_id
      AND msg.id = a.assistant_message_id
     WHERE a.conversation_id = $1
       AND a.household_id = $2
       AND a.requester_user_id = $3
       AND (msg.id IS NULL OR (msg.sequence > $4 AND (msg.context_min_sequence = 0 OR msg.context_min_sequence > $4)))
     ORDER BY a.created_at DESC
     LIMIT 20`,
    [conversationId, member.householdId, member.userId, visibleAfter],
  );
  return rows.map(mapChatActionRow);
}

export async function readActivePendingDraftForPrompt(
  client: PoolClient,
  member: ChatMember,
  conversationId: string,
  now = new Date(),
): Promise<ChatAction | null> {
  const {
    rows: [row],
  } = await client.query<ChatActionRow>(
    `SELECT * FROM chat_actions
     WHERE conversation_id = $1
       AND household_id = $2
       AND requester_user_id = $3
       AND status = 'pending'
       AND expires_at > $4
     LIMIT 1`,
    [conversationId, member.householdId, member.userId, now],
  );
  return row ? mapChatActionRow(row) : null;
}

export async function readChatActionById(
  pool: Pool,
  member: ChatMember,
  actionId: string,
): Promise<ChatAction> {
  if (!isValidUuid(actionId)) {
    throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
  }
  const {
    rows: [row],
  } = await pool.query<ChatActionRow & { privacy_masked: boolean }>(
    `SELECT a.*, u.privacy_masked
     FROM chat_actions a
     JOIN household_members m
       ON m.household_id = a.household_id AND m.user_id = $3 AND m.role = $4
     JOIN users u ON u.id = m.user_id
     WHERE a.id = $1 AND a.household_id = $2 AND a.requester_user_id = $3`,
    [actionId, member.householdId, member.userId, member.role],
  );
  if (!row) {
    throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
  }
  if (row.privacy_masked) {
    throw new LedgerError(
      409,
      "Tampilkan nominal di pengaturan akun sebelum melihat draf.",
    );
  }
  return mapChatActionRow(row);
}

export async function reviseChatAction(
  pool: Pool,
  member: ChatMember,
  actionId: string,
  expectedVersion: number,
  rawPayload: ChatActionCreatePayload | ChatActionUpdatePayload,
  now = new Date(),
): Promise<ChatAction> {
  if (!isValidUuid(actionId)) {
    throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
  }
  return withChatWrite(pool, member, async (client, masked) => {
    if (masked) {
      throw new LedgerError(
        409,
        "Tampilkan nominal di pengaturan akun sebelum mengubah draf.",
      );
    }
    const {
      rows: [existing],
    } = await client.query<ChatActionRow>(
      `SELECT * FROM chat_actions
       WHERE id = $1 AND household_id = $2 AND requester_user_id = $3
       FOR UPDATE`,
      [actionId, member.householdId, member.userId],
    );
    if (!existing) {
      throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
    }
    if (existing.status !== "pending") {
      throw new LedgerError(409, "Draf tindakan sudah tidak aktif.");
    }
    if (existing.version !== expectedVersion) {
      throw new LedgerError(
        409,
        "Draf sudah diperbarui. Gunakan versi terbaru.",
      );
    }

    const room = await getRoomAccess(
      client,
      member,
      existing.conversation_id,
      false,
    );
    if (room.expired) {
      throw new LedgerError(409, "Percakapan sudah kedaluwarsa.");
    }

    let proposalResult: Awaited<
      ReturnType<typeof buildCreateTransactionDraftProposal>
    >;
    if (existing.action_type === "transaction.create") {
      const p = rawPayload as ChatActionCreatePayload;
      proposalResult = await buildCreateTransactionDraftProposal(
        client,
        member.householdId,
        {
          type: p.type,
          amount: p.amount,
          categoryGroup: p.categoryGroup,
          subCategory: p.subCategory,
          accountId: p.accountId,
          occurredAt: p.occurredAt,
          note: p.note,
        },
        now,
      );
    } else if (existing.action_type === "transaction.update") {
      const p = rawPayload as ChatActionUpdatePayload;
      const existingPayload = existing.payload as ChatActionUpdatePayload;
      proposalResult = await buildUpdateTransactionDraftProposal(
        client,
        member.householdId,
        {
          transactionId: existingPayload.transactionId,
          title: p.title,
          amount: p.amount,
          type: p.type,
          categoryGroup: p.categoryGroup,
          subCategory: p.subCategory,
          accountId: p.accountId,
          occurredAt: p.occurredAt,
          note: p.note,
        },
        now,
      );
    } else {
      throw new LedgerError(400, "Draf hapus tidak dapat disunting.");
    }

    if (proposalResult.needsClarification) {
      throw new LedgerError(400, proposalResult.message);
    }

    const nextVersion = existing.version + 1;
    const {
      rows: [updated],
    } = await client.query<ChatActionRow>(
      `UPDATE chat_actions
       SET version = $2,
           payload = $3::jsonb,
           preview = $4::jsonb,
           snapshot = $5::jsonb,
           expires_at = $6,
           updated_at = $7
       WHERE id = $1
       RETURNING *`,
      [
        actionId,
        nextVersion,
        JSON.stringify(proposalResult.payload),
        JSON.stringify(proposalResult.preview),
        JSON.stringify(proposalResult.snapshot),
        nextDraftExpiry(now),
        now,
      ],
    );

    await recordActionAudit(client, {
      householdId: member.householdId,
      actionId,
      conversationKey: existing.conversation_id,
      actorUserId: member.userId,
      actionType: existing.action_type,
      version: nextVersion,
      outcome: "revised",
    });

    return mapChatActionRow(updated);
  });
}

export async function cancelChatAction(
  pool: Pool,
  member: ChatMember,
  actionId: string,
  expectedVersion?: number,
  now = new Date(),
): Promise<ChatAction> {
  if (!isValidUuid(actionId)) {
    throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
  }
  return withChatWrite(pool, member, async (client) => {
    const {
      rows: [existing],
    } = await client.query<ChatActionRow>(
      `SELECT * FROM chat_actions
       WHERE id = $1 AND household_id = $2 AND requester_user_id = $3
       FOR UPDATE`,
      [actionId, member.householdId, member.userId],
    );
    if (!existing) {
      throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
    }
    if (existing.status === "cancelled") {
      return mapChatActionRow(existing);
    }
    if (existing.status !== "pending") {
      throw new LedgerError(409, "Draf tindakan sudah tidak dapat dibatalkan.");
    }
    if (expectedVersion !== undefined && existing.version !== expectedVersion) {
      throw new LedgerError(
        409,
        "Draf sudah diperbarui. Gunakan versi terbaru.",
      );
    }

    const {
      rows: [updated],
    } = await client.query<ChatActionRow>(
      `UPDATE chat_actions
       SET status = 'cancelled', cancelled_at = $2, updated_at = $2
       WHERE id = $1
       RETURNING *`,
      [actionId, now],
    );

    await recordActionAudit(client, {
      householdId: member.householdId,
      actionId,
      conversationKey: existing.conversation_id,
      actorUserId: member.userId,
      actionType: existing.action_type,
      version: existing.version,
      outcome: "cancelled",
    });

    return mapChatActionRow(updated);
  });
}
