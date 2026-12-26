import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { CHAT_LIMITS } from "@/constants/chat";
import { readActivePendingDraftForPrompt } from "@/lib/chatActions";
import {
  type ChatContextMessage,
  type ChatMember,
  getRoomAccess,
  insertMessage,
  loadChatContextMessages,
  shouldTriggerAi,
} from "@/lib/chatLedger";
import { LedgerError } from "@/lib/ledgerErrors";
import type { ChatAction, ChatQuota, SendMessage } from "@/schemas/chat.schema";

export interface PreparedChatTurnMessage {
  mode: "message";
  conversationId: string;
  messageId: string;
}

export interface PreparedChatTurnCompleted {
  mode: "completed";
  conversationId: string;
  messageId: string;
  assistantMessageId: string;
}

export interface PreparedChatTurnAi {
  mode: "ai";
  runId: string;
  conversationId: string;
  messageId: string;
  roomKind: "family" | "private";
  contextMessages: ChatContextMessage[];
  contextMinSequence: number;
  activePendingDraft: ChatAction | null;
  household: {
    name: string;
    timezone: string;
    cutoffDay: number;
  };
}

export type PreparedChatTurn =
  | PreparedChatTurnMessage
  | PreparedChatTurnCompleted
  | PreparedChatTurnAi;

interface QuotaRow {
  timezone: string;
  quota_date: string;
  resets_at: Date;
  user_used: number;
  household_used: number;
  has_active_run: boolean;
}

async function queryQuotaSnapshot(
  db: Pool | PoolClient,
  member: ChatMember,
  now: Date,
): Promise<QuotaRow> {
  const {
    rows: [row],
  } = await db.query<QuotaRow>(
    `WITH member_house AS (
       SELECT h.id AS household_id, h.timezone,
              ($3::timestamptz AT TIME ZONE h.timezone)::date AS quota_date
       FROM households h
       JOIN household_members m ON m.household_id = h.id
       WHERE h.id = $1 AND m.user_id = $2 AND m.role = $4
     )
     SELECT mh.timezone,
            mh.quota_date::text AS quota_date,
            ((mh.quota_date + 1)::timestamp AT TIME ZONE mh.timezone) AS resets_at,
            (SELECT count(*)::int FROM chat_ai_runs r
              WHERE r.household_id = mh.household_id
                AND r.user_id = $2
                AND r.quota_date = mh.quota_date
                AND r.status IN ('running', 'completed', 'stopped')) AS user_used,
            (SELECT count(*)::int FROM chat_ai_runs r
              WHERE r.household_id = mh.household_id
                AND r.quota_date = mh.quota_date
                AND r.status IN ('running', 'completed', 'stopped')) AS household_used,
            EXISTS (
              SELECT 1 FROM chat_ai_runs r
              WHERE r.household_id = mh.household_id
                AND r.user_id = $2
                AND r.status = 'running'
                AND r.created_at > $3::timestamptz - make_interval(secs => $5)
            ) AS has_active_run
     FROM member_house mh`,
    [
      member.householdId,
      member.userId,
      now,
      member.role,
      CHAT_LIMITS.activeRunStaleSeconds,
    ],
  );
  if (!row) throw new LedgerError(403, "Akses buku kas telah berubah.");
  return row;
}

export async function readChatQuota(
  pool: Pool,
  member: ChatMember,
  aiAvailable: boolean,
  now = new Date(),
): Promise<ChatQuota> {
  const row = await queryQuotaSnapshot(pool, member, now);
  return {
    aiAvailable,
    userUsed: row.user_used,
    userLimit: CHAT_LIMITS.dailyUserQuota,
    userRemaining: Math.max(0, CHAT_LIMITS.dailyUserQuota - row.user_used),
    householdUsed: row.household_used,
    householdLimit: CHAT_LIMITS.dailyHouseholdQuota,
    householdRemaining: Math.max(
      0,
      CHAT_LIMITS.dailyHouseholdQuota - row.household_used,
    ),
    resetsAt: row.resets_at.toISOString(),
    timezone: row.timezone,
    hasActiveRun: row.has_active_run,
  };
}

export async function prepareChatTurn(
  pool: Pool,
  member: ChatMember,
  conversationId: string,
  input: SendMessage,
  options: { aiAvailable: boolean; now?: Date },
): Promise<PreparedChatTurn> {
  const now = options.now ?? new Date();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [access],
    } = await client.query<{
      privacy_masked: boolean;
      name: string;
      timezone: string;
      cutoff_day: number;
    }>(
      `SELECT u.privacy_masked, h.name, h.timezone, h.cutoff_day
       FROM household_members m
       JOIN users u ON u.id = m.user_id
       JOIN households h ON h.id = m.household_id
       WHERE m.household_id = $1 AND m.user_id = $2 AND m.role = $3
       FOR SHARE OF m, u`,
      [member.householdId, member.userId, member.role],
    );
    if (!access) throw new LedgerError(403, "Akses buku kas telah berubah.");

    if (input.createPrivate) {
      await client.query(
        `INSERT INTO chat_conversations (id, household_id, owner_user_id)
         VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
        [conversationId, member.householdId, member.userId],
      );
    }

    const room = await getRoomAccess(client, member, conversationId, true);
    if (input.createPrivate && room.kind !== "private") {
      throw new LedgerError(404, "Percakapan tidak ditemukan.");
    }

    let replyToRole: "user" | "assistant" | null = null;
    if (input.replyToId) {
      const {
        rows: [parent],
      } = await client.query<{ sender_role: "user" | "assistant" }>(
        `SELECT sender_role FROM chat_messages
         WHERE conversation_id = $1 AND id = $2 AND sequence > $3
           AND (context_min_sequence = 0 OR context_min_sequence > $3)
           AND NOT $4`,
        [conversationId, input.replyToId, room.visibleAfter, room.expired],
      );
      replyToRole = parent?.sender_role ?? null;
    }

    const invokeAi = shouldTriggerAi(
      room.kind,
      input.body,
      input.askAi,
      replyToRole,
    );

    if (!invokeAi) {
      const messageId = await insertMessage(
        client,
        member,
        room,
        input,
        access.privacy_masked,
      );
      await client.query("COMMIT");
      return { mode: "message", conversationId, messageId };
    }

    if (access.privacy_masked) {
      throw new LedgerError(
        409,
        "Tampilkan nominal di pengaturan akun sebelum mengirim pesan.",
      );
    }
    if (!options.aiAvailable) {
      throw new LedgerError(503, "Layanan Kasin AI belum tersedia sekarang.");
    }

    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 2026))",
      [member.householdId],
    );

    const {
      rows: [existingRun],
    } = await client.query<{
      id: string;
      status: "running" | "completed" | "stopped" | "failed";
      assistant_message_id: string | null;
      is_active: boolean;
    }>(
      `SELECT id, status, assistant_message_id,
              created_at > $3::timestamptz - make_interval(secs => $4) AS is_active
       FROM chat_ai_runs
       WHERE conversation_key = $1 AND prompt_message_id = $2`,
      [conversationId, input.id, now, CHAT_LIMITS.activeRunStaleSeconds],
    );

    if (
      existingRun?.status === "completed" &&
      existingRun.assistant_message_id
    ) {
      const messageId = await insertMessage(
        client,
        member,
        room,
        input,
        access.privacy_masked,
      );
      await client.query("COMMIT");
      return {
        mode: "completed",
        conversationId,
        messageId,
        assistantMessageId: existingRun.assistant_message_id,
      };
    }

    if (existingRun?.status === "running" && existingRun.is_active) {
      throw new LedgerError(409, "Respons AI untuk pesan ini masih diproses.");
    }

    const {
      rows: [otherActive],
    } = await client.query<{ id: string }>(
      `SELECT id FROM chat_ai_runs
       WHERE household_id = $1 AND user_id = $2 AND status = 'running'
         AND created_at > $3::timestamptz - make_interval(secs => $4)
         AND NOT (conversation_key = $5 AND prompt_message_id = $6)
       LIMIT 1`,
      [
        member.householdId,
        member.userId,
        now,
        CHAT_LIMITS.activeRunStaleSeconds,
        conversationId,
        input.id,
      ],
    );
    if (otherActive) {
      throw new LedgerError(
        409,
        "Masih ada jawaban AI yang sedang diproses. Hentikan dulu sebelum bertanya lagi.",
      );
    }

    const {
      rows: [rate],
    } = await client.query<{ count: number; oldest: Date | null }>(
      `SELECT count(*)::int AS count, min(created_at) AS oldest
       FROM chat_ai_runs
       WHERE user_id = $1 AND created_at > $2::timestamptz - interval '60 seconds'
         AND NOT (conversation_key = $3 AND prompt_message_id = $4)`,
      [member.userId, now, conversationId, input.id],
    );
    if (rate && rate.count >= CHAT_LIMITS.rateLimitPerMinute) {
      const elapsedSeconds = rate.oldest
        ? Math.floor((now.getTime() - rate.oldest.getTime()) / 1000)
        : 0;
      const retryAfter = Math.max(1, 60 - elapsedSeconds);
      throw new LedgerError(
        429,
        `Terlalu banyak pertanyaan dalam 1 menit. Coba lagi dalam ${retryAfter} detik.`,
      );
    }

    const {
      rows: [quotaRow],
    } = await client.query<{
      quota_date: string;
      user_used: number;
      household_used: number;
    }>(
      `WITH target_day AS (
         SELECT ($1::timestamptz AT TIME ZONE $2)::date AS quota_date
       )
       SELECT td.quota_date::text AS quota_date,
              (SELECT count(*)::int FROM chat_ai_runs r
                WHERE r.household_id = $3 AND r.user_id = $4
                  AND r.quota_date = td.quota_date
                  AND r.status IN ('running', 'completed', 'stopped')
                  AND NOT (r.conversation_key = $5 AND r.prompt_message_id = $6)) AS user_used,
              (SELECT count(*)::int FROM chat_ai_runs r
                WHERE r.household_id = $3
                  AND r.quota_date = td.quota_date
                  AND r.status IN ('running', 'completed', 'stopped')
                  AND NOT (r.conversation_key = $5 AND r.prompt_message_id = $6)) AS household_used
       FROM target_day td`,
      [
        now,
        access.timezone,
        member.householdId,
        member.userId,
        conversationId,
        input.id,
      ],
    );

    if (quotaRow.user_used >= CHAT_LIMITS.dailyUserQuota) {
      throw new LedgerError(
        429,
        "Kuota AI harian kamu sudah habis. Pesan antaranggota tetap bisa dikirim.",
      );
    }
    if (quotaRow.household_used >= CHAT_LIMITS.dailyHouseholdQuota) {
      throw new LedgerError(
        429,
        "Kuota AI harian buku kas sudah habis. Pesan antaranggota tetap bisa dikirim.",
      );
    }

    const messageId = await insertMessage(
      client,
      member,
      room,
      input,
      access.privacy_masked,
    );

    const {
      rows: [run],
    } = await client.query<{ id: string }>(
      `INSERT INTO chat_ai_runs (
         id, household_id, conversation_id, conversation_key, user_id,
         prompt_message_id, quota_date, status, created_at
       )
       VALUES ($1, $2, $3, $3, $4, $5, $6::date, 'running', $7)
       ON CONFLICT (conversation_key, prompt_message_id) DO UPDATE
         SET id = EXCLUDED.id,
             status = 'running',
             conversation_id = EXCLUDED.conversation_id,
             quota_date = EXCLUDED.quota_date,
             assistant_message_id = NULL,
             error_code = NULL,
             finished_at = NULL,
             created_at = EXCLUDED.created_at
       RETURNING id`,
      [
        randomUUID(),
        member.householdId,
        conversationId,
        member.userId,
        messageId,
        quotaRow.quota_date,
        now,
      ],
    );

    const contextMessages = await loadChatContextMessages(
      client,
      { ...room, expired: false },
      CHAT_LIMITS.maxContextMessages,
    );
    const contextMinSequence = contextMessages.length
      ? contextMessages[0].sequence
      : 0;
    const activePendingDraft = await readActivePendingDraftForPrompt(
      client,
      member,
      conversationId,
      now,
    );

    await client.query("COMMIT");
    return {
      mode: "ai",
      runId: run.id,
      conversationId,
      messageId,
      roomKind: room.kind,
      contextMessages,
      contextMinSequence,
      activePendingDraft,
      household: {
        name: access.name,
        timezone: access.timezone,
        cutoffDay: access.cutoff_day,
      },
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function finishChatAiRun(
  pool: Pool,
  runId: string,
  telemetry: {
    status: "completed" | "stopped" | "failed";
    assistantMessageId?: string | null;
    model?: string | null;
    primaryExpertise?: string | null;
    toolCallsCount?: number;
    modelCallsCount?: number;
    inputTokens?: number;
    outputTokens?: number;
    estimatedCostUsd?: number;
    latencyMs?: number;
    clarificationRequested?: boolean;
    errorCode?: string | null;
  },
) {
  await pool.query(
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
         error_code = $13,
         finished_at = now()
     WHERE id = $1 AND status = 'running'`,
    [
      runId,
      telemetry.status,
      telemetry.assistantMessageId ?? null,
      telemetry.model ?? null,
      telemetry.primaryExpertise ?? null,
      telemetry.toolCallsCount ?? 0,
      telemetry.modelCallsCount ?? 0,
      telemetry.inputTokens ?? 0,
      telemetry.outputTokens ?? 0,
      telemetry.estimatedCostUsd ?? 0,
      telemetry.latencyMs ?? null,
      telemetry.clarificationRequested ?? false,
      telemetry.errorCode ?? null,
    ],
  );
}

export async function stopActiveChatRuns(
  pool: Pool,
  member: ChatMember,
  conversationId?: string,
) {
  await pool.query(
    `UPDATE chat_ai_runs
     SET status = 'stopped', finished_at = now()
     WHERE household_id = $1
       AND user_id = $2
       AND status = 'running'
       AND ($3::uuid IS NULL OR conversation_key = $3)`,
    [member.householdId, member.userId, conversationId ?? null],
  );
}
