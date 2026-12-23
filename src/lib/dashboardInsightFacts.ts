import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { queryHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import { resolveHouseholdPeriod } from "@/lib/householdPeriods";
import type { DashboardInsightFacts } from "@/types/dashboardInsight";
import type { CategoryGroupKey, PeriodScope } from "@/types/domain";
import {
  buildInsightCandidates,
  summarizeInsightSpending,
} from "@/utils/dashboardInsight";

interface WindowRow {
  starts_at: Date;
  ends_at: Date;
  baseline_start: Date;
  baseline_end: Date;
  period_key: string;
  day_start: Date;
  next_day: Date;
}

interface SpendingRow {
  type: "income" | "expense" | "transfer";
  category_group: CategoryGroupKey;
  sub_category: string;
  current_amount: string;
  previous_amount: string;
  current_count: string;
}

export async function readDashboardInsightFacts(
  client: PoolClient,
  householdId: string,
  period: PeriodScope,
  now: Date,
) {
  const monthly = await resolveHouseholdPeriod(client, householdId, now);
  const previous =
    period === "month"
      ? await resolveHouseholdPeriod(
          client,
          householdId,
          new Date(monthly.startsAt.getTime() - 1),
        )
      : monthly;
  const {
    rows: [window],
  } = await client.query<WindowRow>(
    `WITH local_clock AS (
       SELECT $1::timestamptz AT TIME ZONE $2::text AS wall
     ), bounds AS (
       SELECT CASE $3::text
         WHEN 'day' THEN date_trunc('day', wall)
         WHEN 'week' THEN date_trunc('day', wall) - interval '6 days'
         WHEN 'year' THEN date_trunc('year', wall)
         ELSE $4::timestamptz AT TIME ZONE $2::text END AS starts,
       CASE $3::text
         WHEN 'day' THEN date_trunc('day', wall) + interval '1 day'
         WHEN 'week' THEN date_trunc('day', wall) + interval '1 day'
         WHEN 'year' THEN date_trunc('year', wall) + interval '1 year'
         ELSE $5::timestamptz AT TIME ZONE $2::text END AS ends,
       wall
       FROM local_clock
     ), baseline AS (
       SELECT *, CASE $3::text
         WHEN 'day' THEN starts - interval '1 day'
         WHEN 'week' THEN starts - interval '7 days'
         WHEN 'year' THEN starts - interval '1 year'
         ELSE $6::timestamptz AT TIME ZONE $2::text END AS previous_start
       FROM bounds
     )
     SELECT starts AT TIME ZONE $2::text AS starts_at,
       ends AT TIME ZONE $2::text AS ends_at,
       previous_start AT TIME ZONE $2::text AS baseline_start,
       least(previous_start + (wall - starts), starts) AT TIME ZONE $2::text AS baseline_end,
       to_char(starts, 'YYYY-MM-DD') AS period_key,
       date_trunc('day', wall) AT TIME ZONE $2::text AS day_start,
       (date_trunc('day', wall) + interval '1 day') AT TIME ZONE $2::text AS next_day
     FROM baseline`,
    [
      now,
      monthly.timezone,
      period,
      monthly.startsAt,
      monthly.endsAt,
      previous.startsAt,
    ],
  );
  const { rows } = await client.query<SpendingRow>(
    `SELECT type, category_group, sub_category,
       COALESCE(sum(amount) FILTER (WHERE occurred_at >= $2 AND occurred_at <= $3), 0)::text AS current_amount,
       COALESCE(sum(amount) FILTER (WHERE occurred_at >= $4 AND occurred_at < $5), 0)::text AS previous_amount,
       count(*) FILTER (WHERE occurred_at >= $2 AND occurred_at <= $3)::text AS current_count
     FROM transactions
     WHERE household_id = $1 AND (
       (occurred_at >= $2 AND occurred_at <= $3 AND occurred_at < $6)
       OR (occurred_at >= $4 AND occurred_at < $5)
     )
     GROUP BY type, category_group, sub_category
     ORDER BY type, category_group, sub_category`,
    [
      householdId,
      window.starts_at,
      now,
      window.baseline_start,
      window.baseline_end,
      window.ends_at,
    ],
  );
  const budget = await queryHouseholdMonthlyBudget(
    client,
    householdId,
    now,
    monthly,
  );
  const {
    rows: [planner],
  } = await client.query<{ gap: string }>(
    `SELECT COALESCE(sum(greatest(target_amount - current_amount, 0)), 0)::text AS gap
     FROM planners WHERE household_id = $1 AND status <> 'archived'`,
    [householdId],
  );
  const facts: DashboardInsightFacts = {
    period,
    income: rows
      .filter((row) => row.type === "income")
      .reduce((sum, row) => sum + Number(row.current_amount), 0),
    expense: rows
      .filter((row) => row.type === "expense")
      .reduce((sum, row) => sum + Number(row.current_amount), 0),
    count: rows.reduce((sum, row) => sum + Number(row.current_count), 0),
    spending: summarizeInsightSpending(
      rows
        .filter((row) => row.type === "expense")
        .map((row) => ({
          categoryGroup: row.category_group,
          subCategory: row.sub_category,
          current: Number(row.current_amount),
          previous: Number(row.previous_amount),
        })),
    ),
    categories: budget.categories,
    plannerGap: Number(planner.gap),
  };
  const candidates = buildInsightCandidates(facts);
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify([
        4,
        period,
        window.starts_at,
        window.ends_at,
        monthly.startsAt,
        monthly.endsAt,
        candidates,
      ]),
    )
    .digest("hex");
  return { candidates, fingerprint, window };
}

export type DashboardInsightSnapshot = Awaited<
  ReturnType<typeof readDashboardInsightFacts>
>;
