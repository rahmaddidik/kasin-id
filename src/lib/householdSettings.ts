import type { Pool } from "pg";
import {
  ensurePaydayPeriod,
  resolvePaydayPeriod,
} from "@/lib/householdPeriods";
import { LedgerError } from "@/lib/ledgerErrors";
import type { HouseholdSettings } from "@/types/domain";

export async function readHouseholdSettings(
  pool: Pool,
  householdId: string,
  userId: string,
): Promise<HouseholdSettings | null> {
  const {
    rows: [row],
  } = await pool.query<HouseholdSettings>(
    `SELECT h.name AS "householdName", h.cutoff_day AS "cutoffDay", u.privacy_masked AS "privacyMasked",
            h.estimated_monthly_income::double precision AS "estimatedMonthlyIncome",
            h.currency_code AS "currencyCode", h.timezone,
            (SELECT count(*)::int FROM household_members WHERE household_id = h.id) AS "memberCount"
     FROM households h
     JOIN household_members m ON m.household_id = h.id
     JOIN users u ON u.id = m.user_id
     WHERE h.id = $1 AND u.id = $2`,
    [householdId, userId],
  );
  return row ?? null;
}

export async function updateUserPrivacyMasked(
  pool: Pool,
  householdId: string,
  userId: string,
  privacyMasked: boolean,
): Promise<HouseholdSettings | null> {
  const {
    rows: [row],
  } = await pool.query<HouseholdSettings>(
    `UPDATE users u
     SET privacy_masked = $3, updated_at = now()
     FROM household_members m
     JOIN households h ON h.id = m.household_id
     WHERE u.id = $2 AND m.user_id = u.id AND m.household_id = $1
     RETURNING h.name AS "householdName", h.cutoff_day AS "cutoffDay", u.privacy_masked AS "privacyMasked",
            h.estimated_monthly_income::double precision AS "estimatedMonthlyIncome",
            h.currency_code AS "currencyCode", h.timezone,
            (SELECT count(*)::int FROM household_members WHERE household_id = h.id) AS "memberCount"`,
    [householdId, userId, privacyMasked],
  );
  return row ?? null;
}

export async function updateHouseholdDetails(
  pool: Pool,
  householdId: string,
  userId: string,
  payload: {
    householdName?: string;
    cutoffDay?: number;
    estimatedMonthlyIncome?: number | null;
  },
  now = new Date(),
): Promise<HouseholdSettings | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const {
      rows: [household],
    } = await client.query<{
      cutoff_day: number;
      role: string;
    }>(
      `SELECT h.cutoff_day,m.role
       FROM households h JOIN household_members m ON m.household_id=h.id
       WHERE h.id=$1 AND m.user_id=$2 FOR UPDATE OF h,m`,
      [householdId, userId],
    );
    if (!household || household.role !== "owner")
      throw new LedgerError(
        403,
        "Hanya pemilik buku kas yang dapat mengubah pengaturan.",
      );
    const changesCutoff =
      payload.cutoffDay !== undefined &&
      payload.cutoffDay !== household.cutoff_day;
    const previous = changesCutoff
      ? await resolvePaydayPeriod(client, householdId, now)
      : null;
    await client.query(
      `UPDATE households SET name=COALESCE($2,name),cutoff_day=COALESCE($3,cutoff_day),
       estimated_monthly_income=CASE WHEN $4::boolean THEN $5::bigint ELSE estimated_monthly_income END,
       updated_at=now() WHERE id=$1`,
      [
        householdId,
        payload.householdName ?? null,
        payload.cutoffDay ?? null,
        payload.estimatedMonthlyIncome !== undefined,
        payload.estimatedMonthlyIncome ?? null,
      ],
    );
    if (previous?.periodId) {
      const current = await ensurePaydayPeriod(client, householdId, now);
      await client.query(
        `UPDATE household_periods AS target
         SET budget_total_limit = source.budget_total_limit
         FROM household_periods AS source
         WHERE target.id = $2 AND source.id = $1
           AND (source.budget_total_limit IS NOT NULL
             OR EXISTS (SELECT 1 FROM monthly_budgets WHERE period_id = source.id))`,
        [previous.periodId, current.periodId],
      );
      await client.query(
        `INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount)
         SELECT gen_random_uuid(), $2, categories.key, COALESCE(source.limit_amount, 0)
         FROM unnest(enum_range(NULL::category_group_key)) AS categories(key)
         LEFT JOIN monthly_budgets source ON source.period_id = $1 AND source.category_group = categories.key
         WHERE EXISTS (SELECT 1 FROM monthly_budgets WHERE period_id = $1)
         ON CONFLICT (period_id, category_group)
         DO UPDATE SET limit_amount = EXCLUDED.limit_amount, updated_at = now()`,
        [previous.periodId, current.periodId],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  return readHouseholdSettings(pool, householdId, userId);
}
