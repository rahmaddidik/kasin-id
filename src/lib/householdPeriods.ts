import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { LedgerError } from "@/lib/ledgerErrors";
import {
  addDays,
  formatDisplayDate,
  formatFullMonthYear,
  formatShortMonthYear,
} from "@/utils/dateFormat";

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
       SELECT id, timezone, cutoff_day
       FROM households
       WHERE id = $1
     ), existing AS (
       SELECT p.id, p.starts_at, p.ends_at
       FROM household_periods p
       WHERE p.household_id = $1 AND p.starts_at <= $2::timestamptz AND p.ends_at > $2::timestamptz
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
                (SELECT max(ends_at) FROM household_periods WHERE household_id = $1 AND ends_at <= $2::timestamptz)
              ) AS starts_at,
              least(
                min(boundary) FILTER (WHERE boundary > $2::timestamptz),
                (SELECT min(starts_at) FROM household_periods WHERE household_id = $1 AND starts_at > $2::timestamptz)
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
  if (resolved.periodId) {
    return { ...resolved, periodId: resolved.periodId };
  }

  const periodId = randomUUID();
  await client.query(
    `INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      periodId,
      householdId,
      resolved.startsAt,
      resolved.endsAt,
      resolved.timezone,
    ],
  );
  return { ...resolved, periodId };
}

const getWibDay = (date: Date): number => {
  const shifted = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return shifted.getUTCDate();
};

export function formatHouseholdPeriodLabel(
  startsAt: Date,
  endsAt: Date,
): string {
  if (getWibDay(startsAt) === 1 && getWibDay(endsAt) === 1) {
    return formatFullMonthYear(startsAt);
  }
  const inclusiveEnd = addDays(endsAt, -1);
  const startLabel = formatDisplayDate(startsAt).replace(/\s\d{4}$/, "");
  return `${startLabel} – ${formatDisplayDate(inclusiveEnd)}`;
}

export function formatHouseholdPeriodTitle(
  startsAt: Date,
  endsAt: Date,
): string {
  if (getWibDay(startsAt) === 1 && getWibDay(endsAt) === 1) {
    return formatFullMonthYear(startsAt);
  }
  return formatHouseholdPeriodLabel(startsAt, endsAt);
}

export function formatHouseholdShortLegend(
  startsAt: Date,
  endsAt: Date,
): string {
  if (getWibDay(startsAt) === 1 && getWibDay(endsAt) === 1) {
    return formatShortMonthYear(startsAt);
  }
  const inclusiveEnd = addDays(endsAt, -1);
  return formatShortMonthYear(inclusiveEnd);
}
