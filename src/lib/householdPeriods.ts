import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { LedgerError } from "@/lib/ledgerErrors";

export interface HouseholdPeriodBounds {
  periodId: string | null;
  startsAt: Date;
  endsAt: Date;
  timezone: string;
  cutoffDay: number;
}

interface PeriodResolutionRow {
  period_id: string | null;
  starts_at: Date;
  ends_at: Date;
  timezone: string;
  cutoff_day: number;
}

export async function resolveHouseholdPeriod(
  client: Pool | PoolClient,
  householdId: string,
  now = new Date(),
): Promise<HouseholdPeriodBounds> {
  const {
    rows: [row],
  } = await client.query<PeriodResolutionRow>(
    `WITH house AS (
       SELECT id, timezone, debt_cycle_day AS cutoff_day
       FROM households
       WHERE id = $1
     ), existing AS (
       SELECT p.id, p.starts_at, p.ends_at
       FROM household_periods p
       WHERE p.household_id = $1 AND p.payday_cutoff_day IS NULL
         AND p.starts_at <= $2::timestamptz AND p.ends_at > $2::timestamptz
       LIMIT 1
     ), local_month AS (
       SELECT h.timezone, h.cutoff_day,
              date_trunc('month', $2::timestamptz AT TIME ZONE h.timezone) AS starts
       FROM house h
     ), cutoffs AS (
       SELECT lm.timezone, lm.cutoff_day, (
         month_start + (least(lm.cutoff_day::int, extract(day FROM month_start + interval '1 month - 1 day')::int) - 1) * interval '1 day'
       ) AT TIME ZONE lm.timezone AS boundary
       FROM local_month lm
       CROSS JOIN generate_series(lm.starts - interval '1 month', lm.starts + interval '1 month', interval '1 month') AS m(month_start)
     ), computed AS (
       SELECT greatest(
                max(boundary) FILTER (WHERE boundary <= $2::timestamptz),
                (SELECT max(ends_at) FROM household_periods WHERE household_id = $1
                   AND payday_cutoff_day IS NULL AND ends_at <= $2::timestamptz)
              ) AS starts_at,
              least(
                min(boundary) FILTER (WHERE boundary > $2::timestamptz),
                (SELECT min(starts_at) FROM household_periods WHERE household_id = $1
                   AND payday_cutoff_day IS NULL AND starts_at > $2::timestamptz)
              ) AS ends_at
       FROM cutoffs
     )
     SELECT e.id AS period_id,
            COALESCE(e.starts_at, c.starts_at) AS starts_at,
            COALESCE(e.ends_at, c.ends_at) AS ends_at,
            h.timezone,
            h.cutoff_day
     FROM house h
     CROSS JOIN computed c
     LEFT JOIN existing e ON true`,
    [householdId, now],
  );

  if (!row || !row.starts_at || !row.ends_at) {
    throw new LedgerError(404, "Buku kas tidak ditemukan.");
  }

  return {
    periodId: row.period_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    timezone: row.timezone,
    cutoffDay: row.cutoff_day,
  };
}

export async function ensureHouseholdPeriod(
  client: PoolClient,
  householdId: string,
  now = new Date(),
): Promise<HouseholdPeriodBounds & { periodId: string }> {
  await client.query(`SELECT id FROM households WHERE id = $1 FOR UPDATE`, [
    householdId,
  ]);
  const resolved = await resolveHouseholdPeriod(client, householdId, now);
  return ensurePeriodRow(client, householdId, resolved, null);
}

export async function resolvePaydayPeriod(
  client: Pool | PoolClient,
  householdId: string,
  now: Date,
  monthsBack = 0,
): Promise<HouseholdPeriodBounds> {
  const {
    rows: [row],
  } = await client.query<PeriodResolutionRow>(
    `SELECT p.id AS period_id, b.starts_at, b.ends_at, h.timezone, h.cutoff_day
     FROM households h
     CROSS JOIN LATERAL household_payday_bounds($2, h.timezone, h.cutoff_day, $3) b
     LEFT JOIN household_periods p ON p.household_id = h.id
       AND p.payday_cutoff_day = h.cutoff_day AND p.starts_at = b.starts_at
     WHERE h.id = $1`,
    [householdId, now, monthsBack],
  );
  if (!row) throw new LedgerError(404, "Buku kas tidak ditemukan.");
  return {
    periodId: row.period_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    timezone: row.timezone,
    cutoffDay: row.cutoff_day,
  };
}

export async function ensurePaydayPeriod(
  client: PoolClient,
  householdId: string,
  now: Date,
) {
  await client.query(`SELECT id FROM households WHERE id = $1 FOR UPDATE`, [
    householdId,
  ]);
  const resolved = await resolvePaydayPeriod(client, householdId, now);
  return ensurePeriodRow(client, householdId, resolved, resolved.cutoffDay);
}

async function ensurePeriodRow(
  client: PoolClient,
  householdId: string,
  resolved: HouseholdPeriodBounds,
  paydayCutoffDay: number | null,
): Promise<HouseholdPeriodBounds & { periodId: string }> {
  if (resolved.periodId) {
    return { ...resolved, periodId: resolved.periodId };
  }

  const periodId = randomUUID();
  await client.query(
    `INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone, payday_cutoff_day)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      periodId,
      householdId,
      resolved.startsAt,
      resolved.endsAt,
      resolved.timezone,
      paydayCutoffDay,
    ],
  );
  return { ...resolved, periodId };
}

function isCalendarMonth(startsAt: Date, endsAt: Date, timezone: string) {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    day: "numeric",
  });
  return formatter.format(startsAt) === "1" && formatter.format(endsAt) === "1";
}

export function formatHouseholdPeriodLabel(
  startsAt: Date,
  endsAt: Date,
  timezone = "Asia/Jakarta",
): string {
  if (isCalendarMonth(startsAt, endsAt, timezone)) {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: timezone,
      month: "long",
      year: "numeric",
    }).format(startsAt);
  }
  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const inclusiveEnd = new Date(endsAt.getTime() - 1);
  const startLabel = formatter.format(startsAt).replace(/\s\d{4}$/, "");
  return `${startLabel} – ${formatter.format(inclusiveEnd)}`;
}

export function formatHouseholdPeriodTitle(
  startsAt: Date,
  endsAt: Date,
  timezone?: string,
): string {
  return formatHouseholdPeriodLabel(startsAt, endsAt, timezone);
}

export function formatHouseholdShortLegend(
  startsAt: Date,
  endsAt: Date,
  timezone = "Asia/Jakarta",
): string {
  const inclusiveEnd = new Date(endsAt.getTime() - 1);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    month: "short",
    year: "numeric",
  }).format(
    isCalendarMonth(startsAt, endsAt, timezone) ? startsAt : inclusiveEnd,
  );
}
