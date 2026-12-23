import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import {
  type DashboardInsightSnapshot,
  readDashboardInsightFacts,
} from "@/lib/dashboardInsightFacts";
import {
  isDashboardInsightAiAvailable,
  selectDashboardInsight,
} from "@/lib/dashboardInsightGemini";
import type { DashboardInsightResponse } from "@/types/dashboardInsight";
import type { PeriodScope } from "@/types/domain";

const COOLDOWN_MS = 60 * 60 * 1000;
const MAX_DAILY_ATTEMPTS = 8;

interface CacheRow {
  summary: string;
  private_summary: string;
  target_href: string;
  generated_at: Date;
}

interface AttemptRow {
  daily_count: number;
  last_attempt: Date | null;
}

async function readInsight(
  client: PoolClient,
  householdId: string,
  period: PeriodScope,
  snapshot: DashboardInsightSnapshot,
  now: Date,
  aiAvailable: boolean,
): Promise<DashboardInsightResponse> {
  const { candidates, fingerprint, window } = snapshot;
  const {
    rows: [cached],
  } = await client.query<CacheRow>(
    `SELECT summary, private_summary, target_href, generated_at
     FROM ai_insights
     WHERE household_id = $1 AND period_scope = $2 AND period_key = $3
       AND input_fingerprint = $4 AND engine = 'gemini'
       AND private_summary IS NOT NULL AND target_href IS NOT NULL`,
    [householdId, period, window.period_key, fingerprint],
  );
  const fallback = candidates[0];
  const base: DashboardInsightResponse = {
    insight: fallback.messages[0],
    privateInsight: fallback.privateMessage,
    engine: "smart-local",
    href: fallback.href,
    period,
    periodKey: window.period_key,
    fingerprint,
    generatedAt: null,
    canGenerate: false,
    retryAt: null,
  };
  if (cached)
    return {
      ...base,
      insight: cached.summary,
      privateInsight: cached.private_summary,
      engine: "gemini",
      href: cached.target_href,
      generatedAt: cached.generated_at.toISOString(),
    };
  if (!aiAvailable || fallback.id === "empty") return base;

  const {
    rows: [attempt],
  } = await client.query<AttemptRow>(
    `SELECT count(*) FILTER (WHERE attempted_at >= $4 AND attempted_at < $5)::int AS daily_count,
       max(attempted_at) FILTER (WHERE period_scope = $2 AND period_key = $3) AS last_attempt
     FROM dashboard_insight_attempts
     WHERE household_id = $1 AND attempted_at >= least($4, $6::timestamptz - interval '1 hour')`,
    [
      householdId,
      period,
      window.period_key,
      window.day_start,
      window.next_day,
      now,
    ],
  );
  const cooldownEnd = (attempt.last_attempt?.getTime() ?? 0) + COOLDOWN_MS;
  const retryAt = Math.max(
    cooldownEnd,
    attempt.daily_count >= MAX_DAILY_ATTEMPTS ? window.next_day.getTime() : 0,
  );
  return {
    ...base,
    canGenerate: retryAt <= now.getTime(),
    retryAt: retryAt > now.getTime() ? new Date(retryAt).toISOString() : null,
  };
}

async function withInsightTransaction<T>(
  pool: Pool,
  householdId: string,
  write: boolean,
  action: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query(
      write ? "BEGIN" : "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY",
    );
    if (write) {
      await client.query("SELECT id FROM households WHERE id = $1 FOR UPDATE", [
        householdId,
      ]);
    }
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function readHouseholdDashboardInsight(
  pool: Pool,
  householdId: string,
  period: PeriodScope,
  now = new Date(),
  aiAvailable = isDashboardInsightAiAvailable(),
): Promise<DashboardInsightResponse> {
  return withInsightTransaction(pool, householdId, false, async (client) => {
    const snapshot = await readDashboardInsightFacts(
      client,
      householdId,
      period,
      now,
    );
    return readInsight(client, householdId, period, snapshot, now, aiAvailable);
  });
}

export async function generateHouseholdDashboardInsight(
  pool: Pool,
  householdId: string,
  period: PeriodScope,
  options: {
    now?: () => Date;
    aiAvailable?: boolean;
    select?: typeof selectDashboardInsight;
  } = {},
): Promise<DashboardInsightResponse> {
  const clock = options.now ?? (() => new Date());
  const aiAvailable = options.aiAvailable ?? isDashboardInsightAiAvailable();
  const claim = await withInsightTransaction(
    pool,
    householdId,
    true,
    async (client) => {
      const now = clock();
      const snapshot = await readDashboardInsightFacts(
        client,
        householdId,
        period,
        now,
      );
      const response = await readInsight(
        client,
        householdId,
        period,
        snapshot,
        now,
        aiAvailable,
      );
      if (!response.canGenerate) return { response, snapshot, attemptId: null };

      const attemptId = randomUUID();
      await client.query(
        `INSERT INTO dashboard_insight_attempts (id, household_id, period_scope, period_key, attempted_at)
       VALUES ($1, $2, $3, $4, $5)`,
        [attemptId, householdId, period, snapshot.window.period_key, now],
      );
      await client.query(
        `DELETE FROM dashboard_insight_attempts
       WHERE household_id = $1 AND attempted_at < $2::timestamptz - interval '2 days'`,
        [householdId, now],
      );
      return { response, snapshot, attemptId };
    },
  );
  if (!claim.attemptId) return claim.response;

  const selection = await (options.select ?? selectDashboardInsight)(
    claim.snapshot.candidates,
  ).catch(() => null);
  return withInsightTransaction(pool, householdId, true, async (client) => {
    const now = clock();
    const snapshot = await readDashboardInsightFacts(
      client,
      householdId,
      period,
      now,
    );
    if (selection && snapshot.fingerprint === claim.snapshot.fingerprint) {
      const {
        rows: [latest],
      } = await client.query<{ id: string }>(
        `SELECT id FROM dashboard_insight_attempts
         WHERE household_id = $1 AND period_scope = $2 AND period_key = $3
         ORDER BY attempted_at DESC, id DESC LIMIT 1`,
        [householdId, period, snapshot.window.period_key],
      );
      if (latest?.id === claim.attemptId) {
        await client.query(
          `INSERT INTO ai_insights
             (id, household_id, period_scope, period_key, title, summary, engine,
              generated_at, input_fingerprint, private_summary, target_href)
           VALUES ($1, $2, $3, $4, 'AI Saran', $5, 'gemini', $6, $7, $8, $9)
           ON CONFLICT (household_id, period_scope, period_key)
           DO UPDATE SET title = EXCLUDED.title, summary = EXCLUDED.summary,
             engine = EXCLUDED.engine, generated_at = EXCLUDED.generated_at,
             input_fingerprint = EXCLUDED.input_fingerprint,
             private_summary = EXCLUDED.private_summary, target_href = EXCLUDED.target_href`,
          [
            randomUUID(),
            householdId,
            period,
            snapshot.window.period_key,
            selection.insight,
            now,
            snapshot.fingerprint,
            selection.candidate.privateMessage,
            selection.candidate.href,
          ],
        );
      }
    }
    return readInsight(client, householdId, period, snapshot, now, aiAvailable);
  });
}
