import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { PATH } from "@/constants/paths";
import {
  type ChatActionRow,
  type ChatDraftProposal,
  checkSnapshotStaleness,
  mapChatActionRow,
  nextDraftExpiry,
  recordActionAudit,
} from "@/lib/chatActionHelpers";
import {
  cancelChatAction,
  listUserChatActions,
  persistDraftActionTx,
  readActivePendingDraftForPrompt,
  readChatActionById,
  reviseChatAction,
} from "@/lib/chatActionLifecycle";
import {
  buildCreateTransactionDraftProposal,
  buildDeleteTransactionDraftProposal,
  buildUpdateTransactionDraftProposal,
} from "@/lib/chatActionPreview";
import {
  type ChatMember,
  getRoomAccess,
  withChatWrite,
} from "@/lib/chatLedgerCore";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import {
  createHouseholdManualTransactionTx,
  deleteHouseholdTransactionTx,
  updateHouseholdTransactionTx,
} from "@/lib/transactionsLedger";
import type {
  ChatAction,
  ChatActionCreatePayload,
  ChatActionDeletePayload,
  ChatActionResult,
  ChatActionUpdatePayload,
  ChatRoom,
} from "@/schemas/chat.schema";
import { formatRupiah } from "@/utils/formatCurrency";

export {
  cancelChatAction,
  listUserChatActions,
  persistDraftActionTx,
  readActivePendingDraftForPrompt,
  readChatActionById,
  recordActionAudit,
  reviseChatAction,
};

export type ConfirmChatActionOutcome =
  | {
      status: "confirmed";
      idempotent: boolean;
      action: ChatAction;
      sharedMessage: ChatRoom["messages"][number] | null;
    }
  | {
      status: "refreshed";
      reason: "expired" | "stale";
      message: string;
      action: ChatAction;
    }
  | {
      status: "invalid";
      message: string;
      action: ChatAction;
    };

async function rebuildProposalFromAction(
  client: PoolClient,
  householdId: string,
  row: ChatActionRow,
  now: Date,
): Promise<ChatDraftProposal> {
  if (row.action_type === "transaction.create") {
    const p = row.payload as ChatActionCreatePayload;
    const res = await buildCreateTransactionDraftProposal(
      client,
      householdId,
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
    if (res.needsClarification) throw new LedgerError(400, res.message);
    return res;
  }
  if (row.action_type === "transaction.update") {
    const p = row.payload as ChatActionUpdatePayload;
    const res = await buildUpdateTransactionDraftProposal(
      client,
      householdId,
      p,
      now,
    );
    if (res.needsClarification) throw new LedgerError(400, res.message);
    return res;
  }
  const p = row.payload as ChatActionDeletePayload;
  return buildDeleteTransactionDraftProposal(
    client,
    householdId,
    p.transactionId,
  );
}

export async function confirmChatAction(
  pool: Pool,
  member: ChatMember,
  actionId: string,
  expectedVersion: number,
  now = new Date(),
): Promise<ConfirmChatActionOutcome> {
  if (!isValidUuid(actionId)) {
    throw new LedgerError(404, "Draf tindakan tidak ditemukan.");
  }
  return withChatWrite(pool, member, async (client, masked) => {
    if (masked) {
      throw new LedgerError(
        409,
        "Tampilkan nominal di pengaturan akun sebelum mengonfirmasi transaksi.",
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

    const room = await getRoomAccess(
      client,
      member,
      existing.conversation_id,
      true,
    );
    if (room.expired) {
      throw new LedgerError(409, "Percakapan sudah kedaluwarsa.");
    }

    if (
      existing.status === "confirmed" &&
      existing.version === expectedVersion
    ) {
      return {
        status: "confirmed",
        idempotent: true,
        action: mapChatActionRow(existing),
        sharedMessage: null,
      };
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

    const isExpired = existing.expires_at.getTime() <= now.getTime();
    const staleCheck = await checkSnapshotStaleness(
      client,
      member.householdId,
      existing.snapshot,
    );

    if (isExpired || staleCheck.stale) {
      await recordActionAudit(client, {
        householdId: member.householdId,
        actionId,
        conversationKey: existing.conversation_id,
        actorUserId: member.userId,
        actionType: existing.action_type,
        version: existing.version,
        outcome: isExpired ? "expired" : "stale",
        errorCode: staleCheck.reason ?? "EXPIRED",
      });

      try {
        const rebuilt = await rebuildProposalFromAction(
          client,
          member.householdId,
          existing,
          now,
        );
        const nextVersion = existing.version + 1;
        const {
          rows: [refreshed],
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
            JSON.stringify(rebuilt.payload),
            JSON.stringify(rebuilt.preview),
            JSON.stringify(rebuilt.snapshot),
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

        return {
          status: "refreshed",
          reason: isExpired ? "expired" : "stale",
          message: isExpired
            ? "Draf sudah kedaluwarsa. Pratinjau diperbarui, tinjau ulang sebelum menyimpan."
            : "Data rekening atau transaksi berubah. Tinjau ulang pratinjau terbaru sebelum menyimpan.",
          action: mapChatActionRow(refreshed),
        };
      } catch (rebuildError) {
        const errorMessage =
          rebuildError instanceof Error
            ? rebuildError.message
            : "Draf tidak lagi berlaku.";
        const {
          rows: [invalidated],
        } = await client.query<ChatActionRow>(
          `UPDATE chat_actions
           SET status = 'expired', updated_at = $2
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
          outcome: "failed",
          errorCode: "DRAFT_INVALID",
        });
        return {
          status: "invalid",
          message: errorMessage,
          action: mapChatActionRow(invalidated),
        };
      }
    }

    let entityId: string | null = null;
    if (existing.action_type === "transaction.create") {
      const p = existing.payload as ChatActionCreatePayload;
      const created = await createHouseholdManualTransactionTx(
        client,
        member.householdId,
        member.userId,
        p,
        now,
      );
      entityId = created.id;
    } else if (existing.action_type === "transaction.update") {
      const p = existing.payload as ChatActionUpdatePayload;
      const updated = await updateHouseholdTransactionTx(
        client,
        member.householdId,
        p.transactionId,
        p,
        now,
      );
      entityId = updated.id;
    } else {
      const p = existing.payload as ChatActionDeletePayload;
      const deleted = await deleteHouseholdTransactionTx(
        client,
        member.householdId,
        p.transactionId,
      );
      entityId = deleted.id;
    }

    const resultSummary: ChatActionResult = {
      entityId,
      title: existing.preview.title,
      amount: existing.preview.amount,
      transactionType: existing.preview.transactionType,
      accountName: existing.preview.accountName,
      categoryLabel: existing.preview.categoryLabel,
      displayDate: existing.preview.displayDate,
      impactSummary: existing.preview.impactSummary,
      linkHref:
        existing.action_type === "transaction.delete" || !entityId
          ? null
          : `${PATH.transactions}/${entityId}`,
    };

    const {
      rows: [confirmed],
    } = await client.query<ChatActionRow>(
      `UPDATE chat_actions
       SET status = 'confirmed',
           result_entity_id = $2,
           result_summary = $3::jsonb,
           confirmed_at = $4,
           updated_at = $4
       WHERE id = $1
       RETURNING *`,
      [actionId, entityId, JSON.stringify(resultSummary), now],
    );

    await recordActionAudit(client, {
      householdId: member.householdId,
      actionId,
      conversationKey: existing.conversation_id,
      actorUserId: member.userId,
      actionType: existing.action_type,
      version: existing.version,
      outcome: "confirmed",
      entityId,
    });

    let sharedMessage: ChatRoom["messages"][number] | null = null;
    if (room.kind === "family") {
      const sharedId = randomUUID();
      const {
        rows: [rev],
      } = await client.query<{ revision: string }>(
        `UPDATE chat_conversations
         SET revision = revision + 1, last_activity_at = clock_timestamp()
         WHERE id = $1
         RETURNING revision`,
        [existing.conversation_id],
      );
      const amountLabel = formatRupiah(existing.preview.amount).replace(
        "Rp ",
        "Rp",
      );
      const actionVerb =
        existing.action_type === "transaction.create"
          ? "Transaksi tersimpan"
          : existing.action_type === "transaction.update"
            ? "Transaksi diperbarui"
            : "Transaksi dihapus";
      const body = `${actionVerb}: ${existing.preview.title} (${amountLabel} · ${existing.preview.accountName} · ${existing.preview.displayDate}).`;
      const metadata = {
        actionResult: {
          actionId,
          actionType: existing.action_type,
          title: existing.preview.title,
          amount: existing.preview.amount,
          transactionType: existing.preview.transactionType,
          accountName: existing.preview.accountName,
          categoryLabel: existing.preview.categoryLabel,
          displayDate: existing.preview.displayDate,
          impactSummary: existing.preview.impactSummary,
          entityId:
            existing.action_type === "transaction.delete" ? null : entityId,
        },
        links: resultSummary.linkHref
          ? [{ label: "Lihat transaksi", href: resultSummary.linkHref }]
          : undefined,
      };
      const {
        rows: [insertedMsg],
      } = await client.query<{ createdAt: Date }>(
        `INSERT INTO chat_messages (
           conversation_id, id, sequence, sender_role, author_user_id, body,
           reply_to_id, source_message_id, context_min_sequence, metadata
         )
         VALUES ($1, $2, $3, 'assistant', NULL, $4, NULL, NULL, 0, $5::jsonb)
         RETURNING created_at AS "createdAt"`,
        [
          existing.conversation_id,
          sharedId,
          rev.revision,
          body,
          JSON.stringify(metadata),
        ],
      );
      sharedMessage = {
        id: sharedId,
        sequence: rev.revision,
        role: "assistant",
        author: "Kasin AI",
        mine: false,
        body,
        createdAt: insertedMsg.createdAt.toISOString(),
        metadata,
        reply: null,
      };
    } else {
      await client.query(
        `UPDATE chat_conversations
         SET revision = revision + 1, last_activity_at = clock_timestamp()
         WHERE id = $1`,
        [existing.conversation_id],
      );
    }

    return {
      status: "confirmed",
      idempotent: false,
      action: mapChatActionRow(confirmed),
      sharedMessage,
    };
  });
}
