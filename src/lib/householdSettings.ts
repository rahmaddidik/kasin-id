import type { Pool } from "pg";
import { ensureHouseholdPeriod } from "@/lib/householdPeriods";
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
      earliest: Date;
    }>(
      `SELECT h.cutoff_day,m.role,LEAST(h.created_at,$3::timestamptz,
        (SELECT min(occurred_at) FROM transactions WHERE household_id=h.id),
        (SELECT min(starts_at) FROM household_periods WHERE household_id=h.id)) AS earliest
       FROM households h JOIN household_members m ON m.household_id=h.id
       WHERE h.id=$1 AND m.user_id=$2 FOR UPDATE OF h,m`,
      [householdId, userId, now],
    );
    if (!household || household.role !== "owner")
      throw new LedgerError(
        403,
        "Hanya pemilik buku kas yang dapat mengubah pengaturan.",
      );
    if (
      payload.cutoffDay !== undefined &&
      payload.cutoffDay !== household.cutoff_day
    ) {
      let cursor = now;
      for (;;) {
        const period = await ensureHouseholdPeriod(client, householdId, cursor);
        if (period.startsAt <= household.earliest) break;
        cursor = new Date(period.startsAt.getTime() - 1);
      }
    }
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
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  return readHouseholdSettings(pool, householdId, userId);
}
