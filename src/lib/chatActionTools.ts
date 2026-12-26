import {
  buildCreateTransactionDraftProposal,
  buildDeleteTransactionDraftProposal,
  buildUpdateTransactionDraftProposal,
} from "@/lib/chatActionPreview";
import {
  CHAT_TOOL_STATUS_LABELS,
  prepareCreateDraftArgsSchema,
  prepareDeleteDraftArgsSchema,
  prepareUpdateDraftArgsSchema,
} from "@/lib/chatToolDeclarations";
import type { ChatToolContext, ChatToolResult } from "@/lib/chatTools";

export async function executeChatDraftTool(
  name: string,
  rawArgs: unknown,
  context: ChatToolContext,
  now: Date,
): Promise<ChatToolResult | null> {
  const { pool, member } = context;

  if (name === "prepare_create_transaction_draft") {
    const args = prepareCreateDraftArgsSchema.parse(rawArgs ?? {});
    const client = await pool.connect();
    try {
      const result = await buildCreateTransactionDraftProposal(
        client,
        member.householdId,
        args,
        now,
      );
      if (result.needsClarification) {
        return {
          statusLabel: CHAT_TOOL_STATUS_LABELS.prepare_create_transaction_draft,
          usedLedgerData: true,
          quickReplies: result.quickReplies,
          data: {
            needsClarification: true,
            reason: result.reason,
            message: result.message,
            options: result.quickReplies.map((item) => item.label),
          },
        };
      }
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.prepare_create_transaction_draft,
        usedLedgerData: true,
        dataFetchedAt: now.toISOString(),
        draftProposal: result,
        data: {
          draftReady: true,
          preview: result.preview,
        },
      };
    } finally {
      client.release();
    }
  }

  if (name === "prepare_update_transaction_draft") {
    const args = prepareUpdateDraftArgsSchema.parse(rawArgs ?? {});
    const client = await pool.connect();
    try {
      const result = await buildUpdateTransactionDraftProposal(
        client,
        member.householdId,
        args,
        now,
      );
      if (result.needsClarification) {
        return {
          statusLabel: CHAT_TOOL_STATUS_LABELS.prepare_update_transaction_draft,
          usedLedgerData: true,
          quickReplies: result.quickReplies,
          data: {
            needsClarification: true,
            reason: result.reason,
            message: result.message,
            options: result.quickReplies.map((item) => item.label),
          },
        };
      }
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.prepare_update_transaction_draft,
        usedLedgerData: true,
        dataFetchedAt: now.toISOString(),
        draftProposal: result,
        data: {
          draftReady: true,
          preview: result.preview,
        },
      };
    } finally {
      client.release();
    }
  }

  if (name === "prepare_delete_transaction_draft") {
    const args = prepareDeleteDraftArgsSchema.parse(rawArgs ?? {});
    const client = await pool.connect();
    try {
      const result = await buildDeleteTransactionDraftProposal(
        client,
        member.householdId,
        args.transactionId,
      );
      return {
        statusLabel: CHAT_TOOL_STATUS_LABELS.prepare_delete_transaction_draft,
        usedLedgerData: true,
        dataFetchedAt: now.toISOString(),
        draftProposal: result,
        data: {
          draftReady: true,
          preview: result.preview,
        },
      };
    } finally {
      client.release();
    }
  }

  return null;
}
