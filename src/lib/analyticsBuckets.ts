import type { PoolClient } from "pg";
import { CATEGORY_GROUP_KEYS } from "@/constants/categories";
import type { HouseholdPeriodBounds } from "@/lib/householdPeriods";
import type { CategoryGroupKey, TransactionType } from "@/types/domain";
import { addDays, MONTH_SHORT_NAMES } from "@/utils/dateFormat";

export interface AnalyticsTxRow {
  type: TransactionType;
  category_group: CategoryGroupKey;
  amount: string;
  occurred_at: Date;
}

export interface TimeBucket {
  label: string;
  start: Date;
  end: Date;
  dateRange?: string;
}

export interface WindowSpec {
  start: Date;
  end: Date;
  title: string;
  legend: string;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const getWibParts = (date: Date) => {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
};

export const makeWibMidnight = (
  year: number,
  month: number,
  day: number,
): Date => new Date(Date.UTC(year, month, day, 0, 0, 0) - WIB_OFFSET_MS);

export async function buildMonthBuckets(
  client: PoolClient,
  { startsAt, endsAt, timezone }: HouseholdPeriodBounds,
): Promise<TimeBucket[]> {
  const { rows } = await client.query<{ start: Date; end: Date }>(
    `WITH boundaries AS (
       SELECT n, (($1::timestamptz AT TIME ZONE $3::text)
                  + n * interval '7 days') AT TIME ZONE $3::text AS boundary
       FROM generate_series(1, 3) AS weeks(n)
     ), starts AS (
       SELECT 0 AS n, $1::timestamptz AS boundary
       UNION ALL
       SELECT n, boundary FROM boundaries WHERE boundary < $2::timestamptz
     )
     SELECT boundary AS start, lead(boundary, 1, $2::timestamptz) OVER (ORDER BY n) AS "end"
     FROM starts ORDER BY n`,
    [startsAt, endsAt, timezone],
  );
  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return rows.map(({ start, end }, index) => ({
    label: `Minggu ${index + 1}`,
    start,
    end,
    dateRange: formatter.formatRange(start, new Date(end.getTime() - 1)),
  }));
}

export const buildDayBuckets = (start: Date): TimeBucket[] => {
  const hours = [0, 6, 12, 18, 24];
  const labels = ["00–06", "06–12", "12–18", "18–24"];
  return labels.map((label, index) => ({
    label,
    start: new Date(start.getTime() + hours[index] * 3_600_000),
    end: new Date(start.getTime() + hours[index + 1] * 3_600_000),
  }));
};

export const buildWeekBuckets = (start: Date): TimeBucket[] =>
  Array.from({ length: 7 }, (_, index) => {
    const bucketStart = addDays(start, index);
    const p = getWibParts(bucketStart);
    return {
      label: `${p.day} ${MONTH_SHORT_NAMES[p.month]}`,
      start: bucketStart,
      end: addDays(bucketStart, 1),
    };
  });

export const buildYearBuckets = (year: number): TimeBucket[] =>
  [0, 2, 4, 6, 8, 10].map((month) => ({
    label: MONTH_SHORT_NAMES[month],
    start: makeWibMidnight(year, month, 1),
    end: makeWibMidnight(year, month + 2, 1),
  }));

export const formatPercentDelta = (
  current: number,
  baseline: number,
  suffix: string,
): { label: string; hasBase: boolean } => {
  if (baseline <= 0) {
    return current > 0
      ? { label: "Baru", hasBase: false }
      : { label: `0% ${suffix}`.trim(), hasBase: false };
  }
  const pct = Math.round(((current - baseline) / baseline) * 100);
  const signed = pct > 0 ? `+${pct}%` : `${pct}%`;
  return { label: `${signed} ${suffix}`.trim(), hasBase: true };
};

export const sumWindowCashflow = (
  rows: readonly AnalyticsTxRow[],
  start: Date,
  end: Date,
) => {
  const inWindow = rows.filter(
    (row) => row.occurred_at >= start && row.occurred_at < end,
  );
  const incomeRows = inWindow.filter((row) => row.type === "income");
  const expenseRows = inWindow.filter((row) => row.type === "expense");
  const income = incomeRows.reduce((sum, row) => sum + Number(row.amount), 0);
  const expense = expenseRows.reduce((sum, row) => sum + Number(row.amount), 0);

  const categorySpent = new Map<CategoryGroupKey, number>();
  for (const key of CATEGORY_GROUP_KEYS) {
    const spent = inWindow
      .filter((row) =>
        key === "saving"
          ? (row.type === "transfer" || row.type === "expense") &&
            row.category_group === "saving"
          : row.type === "expense" && row.category_group === key,
      )
      .reduce((sum, row) => sum + Number(row.amount), 0);
    categorySpent.set(key, spent);
  }

  return {
    income,
    expense,
    netCashflow: income - expense,
    txCount: inWindow.length,
    incomeCount: incomeRows.length,
    expenseCount: expenseRows.length,
    categorySpent,
  };
};
