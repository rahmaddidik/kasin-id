import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { CHAT_LIMITS } from "@/constants/chat";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  ChatAction,
  ChatActionCreatePayload,
  ChatActionDeletePayload,
  ChatActionPreview,
  ChatActionResult,
  ChatActionStatus,
  ChatActionType,
  ChatActionUpdatePayload,
  ChatQuickReply,
} from "@/schemas/chat.schema";
import { formatRupiah } from "@/utils/formatCurrency";

export interface ActiveAccountRow {
  id: string;
  name: string;
  balance: string;
  opening_balance: string;
  reported_opening_at: Date;
  archived_at: Date | null;
}

export interface ChatActionSnapshot {
  accounts: Array<{
    id: string;
    balance: number;
    openingBalance?: number;
  }>;
  transactionId?: string;
  transactionUpdatedAt?: string;
  isIncludedOpeningExpense?: boolean;
}

export interface ChatDraftProposal {
  actionType: ChatActionType;
  payload:
    | ChatActionCreatePayload
    | ChatActionUpdatePayload
    | ChatActionDeletePayload;
  preview: ChatActionPreview;
  snapshot: ChatActionSnapshot;
}

export interface ChatClarificationResult {
  needsClarification: true;
  reason: "missing_account" | "ambiguous_account";
  message: string;
  quickReplies: ChatQuickReply[];
}

export type ChatProposalResult =
  | ({ needsClarification?: false } & ChatDraftProposal)
  | ChatClarificationResult;

export interface ChatActionRow {
  id: string;
  household_id: string;
  conversation_id: string;
  requester_user_id: string;
  source_message_id: string | null;
  assistant_message_id: string | null;
  action_type: ChatActionType;
  version: number;
  status: ChatActionStatus;
  payload:
    | ChatActionCreatePayload
    | ChatActionUpdatePayload
    | ChatActionDeletePayload;
  preview: ChatActionPreview;
  snapshot: ChatActionSnapshot;
  expires_at: Date;
  result_entity_id: string | null;
  result_summary: ChatActionResult | null;
  created_at: Date;
  updated_at: Date;
  confirmed_at: Date | null;
  cancelled_at: Date | null;
}

export function formatAmountCompactId(amount: number): string {
  return formatRupiah(amount).replace("Rp ", "Rp");
}

export function mapChatActionRow(row: ChatActionRow): ChatAction {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    sourceMessageId: row.source_message_id,
    assistantMessageId: row.assistant_message_id,
    actionType: row.action_type,
    version: row.version,
    status: row.status,
    expiresAt: row.expires_at.toISOString(),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    confirmedAt: row.confirmed_at ? row.confirmed_at.toISOString() : null,
    cancelledAt: row.cancelled_at ? row.cancelled_at.toISOString() : null,
    payload: row.payload,
    preview: row.preview,
    result: row.result_summary,
  };
}

export function nextDraftExpiry(now: Date): Date {
  return new Date(now.getTime() + CHAT_LIMITS.draftExpiryMinutes * 60_000);
}

export async function recordActionAudit(
  client: PoolClient,
  params: {
    householdId: string;
    actionId: string;
    conversationKey: string;
    actorUserId: string;
    actionType: ChatActionType;
    version: number;
    outcome:
      | "drafted"
      | "revised"
      | "confirmed"
      | "cancelled"
      | "expired"
      | "stale"
      | "failed";
    entityId?: string | null;
    errorCode?: string | null;
  },
) {
  await client.query(
    `INSERT INTO chat_action_audits (
       id, household_id, action_id, conversation_key, actor_user_id,
       action_type, version, outcome, entity_type, entity_id, error_code
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'transaction', $9, $10)`,
    [
      randomUUID(),
      params.householdId,
      params.actionId,
      params.conversationKey,
      params.actorUserId,
      params.actionType,
      params.version,
      params.outcome,
      params.entityId ?? null,
      params.errorCode ?? null,
    ],
  );
}

export async function resolveOccurredAtInTimezone(
  client: PoolClient,
  timezone: string,
  input: {
    occurredAt?: string;
    occurredDate?: string;
    occurredTime?: string;
  },
  now: Date,
): Promise<Date> {
  if (input.occurredDate) {
    const timePart = input.occurredTime
      ? `${input.occurredTime}:00`
      : "12:00:00";
    const localTimestamp = `${input.occurredDate} ${timePart}`;
    const {
      rows: [row],
    } = await client.query<{ ts: Date }>(
      "SELECT ($1::timestamp AT TIME ZONE $2) AS ts",
      [localTimestamp, timezone],
    );
    if (!row || Number.isNaN(row.ts.getTime())) {
      throw new LedgerError(400, "Tanggal transaksi tidak valid.");
    }
    return row.ts;
  }
  if (input.occurredAt) {
    const parsed = new Date(input.occurredAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new LedgerError(400, "Tanggal transaksi tidak valid.");
    }
    return parsed;
  }
  return now;
}

export async function resolveAccountForDraft(
  client: PoolClient,
  householdId: string,
  input: { accountId?: string; accountName?: string },
): Promise<
  | { ok: true; account: ActiveAccountRow }
  | { ok: false; clarification: ChatClarificationResult }
> {
  const { rows: accounts } = await client.query<ActiveAccountRow>(
    `SELECT id, name, balance::text, opening_balance::text, reported_opening_at, archived_at
     FROM accounts
     WHERE household_id = $1 AND archived_at IS NULL
     ORDER BY name ASC`,
    [householdId],
  );
  if (accounts.length === 0) {
    throw new LedgerError(400, "Belum ada rekening aktif di buku kas ini.");
  }

  if (input.accountId && isValidUuid(input.accountId)) {
    const byId = accounts.find((acc) => acc.id === input.accountId);
    if (!byId) {
      throw new LedgerError(404, "Rekening tidak ditemukan.");
    }
    return { ok: true, account: byId };
  }

  const query = input.accountName?.trim();
  if (!query) {
    return {
      ok: false,
      clarification: {
        needsClarification: true,
        reason: "missing_account",
        message: "Pakai rekening mana?",
        quickReplies: accounts.slice(0, 6).map((acc) => ({
          label: acc.name,
          prompt: acc.name,
        })),
      },
    };
  }

  const lower = query.toLowerCase();
  const exactMatches = accounts.filter(
    (acc) => acc.name.toLowerCase() === lower,
  );
  if (exactMatches.length === 1) {
    return { ok: true, account: exactMatches[0] };
  }

  const partialMatches = accounts.filter((acc) =>
    acc.name.toLowerCase().includes(lower),
  );
  if (partialMatches.length === 1) {
    return { ok: true, account: partialMatches[0] };
  }

  if (partialMatches.length > 1) {
    return {
      ok: false,
      clarification: {
        needsClarification: true,
        reason: "ambiguous_account",
        message: `Ada ${partialMatches.length} rekening yang cocok dengan "${query}". Pilih salah satu:`,
        quickReplies: partialMatches.slice(0, 6).map((acc) => ({
          label: acc.name,
          prompt: acc.name,
        })),
      },
    };
  }

  return {
    ok: false,
    clarification: {
      needsClarification: true,
      reason: "missing_account",
      message: `Rekening "${query}" belum ditemukan. Pilih rekening yang tersedia:`,
      quickReplies: accounts.slice(0, 6).map((acc) => ({
        label: acc.name,
        prompt: acc.name,
      })),
    },
  };
}

export async function checkSnapshotStaleness(
  client: PoolClient,
  householdId: string,
  snapshot: ChatActionSnapshot,
): Promise<{ stale: boolean; reason?: string }> {
  if (snapshot.accounts.length > 0) {
    const ids = snapshot.accounts.map((acc) => acc.id);
    const { rows } = await client.query<{
      id: string;
      balance: string;
      opening_balance: string;
      archived_at: Date | null;
    }>(
      `SELECT id, balance::text, opening_balance::text, archived_at
       FROM accounts
       WHERE household_id = $1 AND id = ANY($2::uuid[])
       ORDER BY id ASC
       FOR UPDATE`,
      [householdId, ids],
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const expected of snapshot.accounts) {
      const current = byId.get(expected.id);
      if (!current || current.archived_at !== null) {
        return { stale: true, reason: "account_changed" };
      }
      if (Number(current.balance) !== expected.balance) {
        return { stale: true, reason: "balance_changed" };
      }
      if (
        expected.openingBalance !== undefined &&
        Number(current.opening_balance) !== expected.openingBalance
      ) {
        return { stale: true, reason: "opening_balance_changed" };
      }
    }
  }

  if (snapshot.transactionId) {
    const {
      rows: [tx],
    } = await client.query<{ updated_at: Date }>(
      `SELECT updated_at FROM transactions
       WHERE household_id = $1 AND id = $2
       FOR UPDATE`,
      [householdId, snapshot.transactionId],
    );
    if (!tx) {
      return { stale: true, reason: "transaction_deleted" };
    }
    if (
      snapshot.transactionUpdatedAt &&
      tx.updated_at.toISOString() !== snapshot.transactionUpdatedAt
    ) {
      return { stale: true, reason: "transaction_updated" };
    }
  }

  return { stale: false };
}
