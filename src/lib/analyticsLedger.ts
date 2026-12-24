import type { Pool, PoolClient } from "pg";
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import {
  type AnalyticsTxRow,
  buildDayBuckets,
  buildMonthBuckets,
  buildWeekBuckets,
  buildYearBuckets,
  formatPercentDelta,
  getWibParts,
  makeWibMidnight,
  sumWindowCashflow,
  type TimeBucket,
  type WindowSpec,
} from "@/lib/analyticsBuckets";
import {
  formatHouseholdPeriodTitle,
  formatHouseholdShortLegend,
  resolvePaydayPeriod,
} from "@/lib/householdPeriods";
import { LedgerError } from "@/lib/ledgerErrors";
import type {
  AnalyticsComparisonRow,
  AnalyticsPoint,
  AnalyticsReportResponse,
  PeriodScope,
} from "@/types/domain";
import { addDays, formatDisplayDate } from "@/utils/dateFormat";
import { formatRupiah } from "@/utils/formatCurrency";

export async function readHouseholdAnalyticsReport(
  pool: Pool,
  householdId: string,
  period: PeriodScope,
  offset = 0,
  now = new Date(),
): Promise<AnalyticsReportResponse> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const report = await queryAnalyticsReport(
      client,
      householdId,
      period,
      offset,
      now,
    );
    await client.query("COMMIT");
    return report;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function queryAnalyticsReport(
  client: PoolClient,
  householdId: string,
  period: PeriodScope,
  offset: number,
  now: Date,
): Promise<AnalyticsReportResponse> {
  const safeOffset = Math.min(0, Math.trunc(offset));
  const {
    rows: [houseRow],
  } = await client.query<{ id: string }>(
    `SELECT id FROM households WHERE id = $1`,
    [householdId],
  );
  if (!houseRow) {
    throw new LedgerError(404, "Buku kas tidak ditemukan.");
  }

  const nowParts = getWibParts(now);
  let currentWindow: WindowSpec;
  let baselineWindow: WindowSpec;
  let currentBuckets: TimeBucket[];
  let baselineBuckets: TimeBucket[];

  if (period === "day") {
    const curStart = addDays(
      makeWibMidnight(nowParts.year, nowParts.month, nowParts.day),
      safeOffset,
    );
    const curEnd = addDays(curStart, 1);
    const baseStart = addDays(curStart, -1);
    const baseEnd = curStart;
    currentWindow = {
      start: curStart,
      end: curEnd,
      title: formatDisplayDate(curStart),
      legend: formatDisplayDate(curStart),
    };
    baselineWindow = {
      start: baseStart,
      end: baseEnd,
      title: formatDisplayDate(baseStart),
      legend: formatDisplayDate(baseStart),
    };
    currentBuckets = buildDayBuckets(curStart);
    baselineBuckets = buildDayBuckets(baseStart);
  } else if (period === "week") {
    const todayStart = makeWibMidnight(
      nowParts.year,
      nowParts.month,
      nowParts.day,
    );
    const curStart = addDays(todayStart, -6 + safeOffset * 7);
    const curEnd = addDays(curStart, 7);
    const baseStart = addDays(curStart, -7);
    const baseEnd = curStart;
    const formatRange = (s: Date, e: Date) =>
      `${formatDisplayDate(s).replace(/\s\d{4}$/, "")} – ${formatDisplayDate(addDays(e, -1))}`;
    currentWindow = {
      start: curStart,
      end: curEnd,
      title: formatRange(curStart, curEnd),
      legend: "7 Hari",
    };
    baselineWindow = {
      start: baseStart,
      end: baseEnd,
      title: formatRange(baseStart, baseEnd),
      legend: "7 Hari Lalu",
    };
    currentBuckets = buildWeekBuckets(curStart);
    baselineBuckets = buildWeekBuckets(baseStart);
  } else if (period === "year") {
    const curYear = nowParts.year + safeOffset;
    const baseYear = curYear - 1;
    currentWindow = {
      start: makeWibMidnight(curYear, 0, 1),
      end: makeWibMidnight(curYear + 1, 0, 1),
      title: `Tahun ${curYear}`,
      legend: String(curYear),
    };
    baselineWindow = {
      start: makeWibMidnight(baseYear, 0, 1),
      end: makeWibMidnight(baseYear + 1, 0, 1),
      title: `Tahun ${baseYear}`,
      legend: String(baseYear),
    };
    currentBuckets = buildYearBuckets(curYear);
    baselineBuckets = buildYearBuckets(baseYear);
  } else {
    const current = await resolvePaydayPeriod(
      client,
      householdId,
      now,
      -safeOffset,
    );
    const baseline = await resolvePaydayPeriod(
      client,
      householdId,
      now,
      1 - safeOffset,
    );
    const cur = { start: current.startsAt, end: current.endsAt };
    const base = { start: baseline.startsAt, end: baseline.endsAt };
    currentWindow = {
      start: cur.start,
      end: cur.end,
      title: formatHouseholdPeriodTitle(cur.start, cur.end, current.timezone),
      legend: formatHouseholdShortLegend(cur.start, cur.end, current.timezone),
    };
    baselineWindow = {
      start: base.start,
      end: base.end,
      title: formatHouseholdPeriodTitle(
        base.start,
        base.end,
        baseline.timezone,
      ),
      legend: formatHouseholdShortLegend(
        base.start,
        base.end,
        baseline.timezone,
      ),
    };
    currentBuckets = await buildMonthBuckets(client, current);
    baselineBuckets = await buildMonthBuckets(client, baseline);
  }

  const { rows: txRows } = await client.query<AnalyticsTxRow>(
    `SELECT type, category_group, amount::text, occurred_at
     FROM transactions
     WHERE household_id = $1
       AND occurred_at >= $2::timestamptz
       AND occurred_at < $3::timestamptz
       AND occurred_at <= $4::timestamptz
     ORDER BY occurred_at ASC`,
    [householdId, baselineWindow.start, currentWindow.end, now],
  );

  const curTotals = sumWindowCashflow(
    txRows,
    currentWindow.start,
    currentWindow.end,
  );
  const baseTotals = sumWindowCashflow(
    txRows,
    baselineWindow.start,
    baselineWindow.end,
  );

  let cumCurrent = 0;
  let cumBaseline = 0;
  const nowMs = now.getTime();
  let lastActiveBucketIdx = currentBuckets.length - 1;
  if (safeOffset === 0) {
    const idx = currentBuckets.findIndex(
      (b) => b.start.getTime() <= nowMs && nowMs < b.end.getTime(),
    );
    if (idx >= 0) {
      lastActiveBucketIdx = idx;
    }
  }

  const points: AnalyticsPoint[] = currentBuckets.map((bucket, idx) => {
    const baseBucket = baselineBuckets[idx];
    const curBucketStats = sumWindowCashflow(txRows, bucket.start, bucket.end);
    const baseBucketStats = baseBucket
      ? sumWindowCashflow(txRows, baseBucket.start, baseBucket.end)
      : { income: 0, expense: 0, netCashflow: 0 };

    cumBaseline += baseBucketStats.netCashflow;
    const isFuture = safeOffset === 0 && idx > lastActiveBucketIdx;
    if (!isFuture) {
      cumCurrent += curBucketStats.netCashflow;
    }

    return {
      label: bucket.label,
      dateRange: bucket.dateRange,
      baselineDateRange: baseBucket?.dateRange,
      current: isFuture ? null : cumCurrent,
      baseline: baseBucket ? cumBaseline : null,
      income: isFuture ? 0 : curBucketStats.income,
      expense: isFuture ? 0 : curBucketStats.expense,
      isCurrentCheckpoint: idx === lastActiveBucketIdx,
    };
  });

  const barPoints: AnalyticsPoint[] = points.map((pt) => ({
    ...pt,
    forecast: false,
  }));

  const nonSavingTotal = CATEGORY_GROUP_KEYS.filter(
    (key) => key !== "saving",
  ).reduce((sum, key) => sum + (curTotals.categorySpent.get(key) ?? 0), 0);

  const categoryComparisons: AnalyticsComparisonRow[] = CATEGORY_GROUP_KEYS.map(
    (key) => {
      const curSpent = curTotals.categorySpent.get(key) ?? 0;
      const baseSpent = baseTotals.categorySpent.get(key) ?? 0;
      const shareLabel =
        key !== "saving" && nonSavingTotal > 0
          ? `${Math.round((curSpent / nonSavingTotal) * 100)}%`
          : undefined;
      const delta = formatPercentDelta(curSpent, baseSpent, "");
      const isPositive =
        key === "saving" ? curSpent >= baseSpent : curSpent <= baseSpent;

      return {
        key,
        label:
          key === "saving" ? "Saving (Tabungan)" : CATEGORY_GROUPS[key].label,
        shareLabel,
        amountLabel: formatRupiah(curSpent, { compact: true }),
        deltaLabel: delta.label,
        colorKey: key,
        isPositive,
      };
    },
  );

  const vsPrevDiff = curTotals.netCashflow - baseTotals.netCashflow;
  const incomeDelta = formatPercentDelta(
    curTotals.income,
    baseTotals.income,
    `vs ${baselineWindow.legend}`,
  );
  const expenseDelta = formatPercentDelta(
    curTotals.expense,
    baseTotals.expense,
    curTotals.expense <= baseTotals.expense ? "hemat" : "naik",
  );
  const cashflowDelta =
    baseTotals.netCashflow > 0
      ? formatPercentDelta(
          curTotals.netCashflow,
          baseTotals.netCashflow,
          `vs ${baselineWindow.legend}`,
        ).label
      : curTotals.netCashflow >= 0
        ? "Surplus"
        : "Defisit";

  const surplusPct =
    curTotals.income > 0
      ? Math.round((curTotals.netCashflow / curTotals.income) * 100)
      : 0;
  const savingSpent = curTotals.categorySpent.get("saving") ?? 0;
  const savingRatio =
    curTotals.income > 0 ? (savingSpent / curTotals.income) * 100 : 0;
  const computedScore =
    curTotals.income === 0 && curTotals.expense === 0
      ? 50
      : Math.max(
          20,
          Math.min(98, Math.round(60 + surplusPct * 0.25 + savingRatio * 0.2)),
        );

  return {
    period,
    periodTitle: currentWindow.title,
    transactionWindow: {
      startsAt: currentWindow.start.toISOString(),
      endsAt: currentWindow.end.toISOString(),
      asOf: now.toISOString(),
    },
    comparisonSubtitle: `vs ${baselineWindow.title}`,
    canGoPrev: safeOffset > -12,
    canGoNext: safeOffset < 0,
    totalIncome: curTotals.income,
    totalExpense: curTotals.expense,
    netCashflow: curTotals.netCashflow,
    incomeDeltaLabel: incomeDelta.label,
    expenseDeltaLabel: expenseDelta.label,
    expenseDeltaPositive: curTotals.expense <= baseTotals.expense,
    cashflowDeltaLabel: cashflowDelta,
    chartTitle:
      period === "year"
        ? `Cashflow ${currentWindow.legend}`
        : "Tren Net Cashflow",
    chartDeltaPill: `${formatRupiah(vsPrevDiff, { compact: true, signed: true })} vs ${baselineWindow.legend}`,
    chartDeltaPositive: vsPrevDiff >= 0,
    currentLegendLabel: currentWindow.legend,
    baselineLegendLabel: baselineWindow.legend,
    points,
    barPoints,
    comparisonSectionTitle: `Ringkasan Kategori (vs ${baselineWindow.legend})`,
    categoryComparisons,
    healthTitle: `Skor Cashflow: ${computedScore}/100`,
    healthBadgeLabel:
      curTotals.netCashflow > 0
        ? "Sehat & Surplus"
        : curTotals.netCashflow === 0
          ? "Seimbang"
          : "Perlu Penghematan",
    healthBadgePositive: curTotals.netCashflow >= 0,
    healthDescription:
      curTotals.txCount === 0
        ? "Belum ada transaksi pada periode ini. Catat pemasukan dan pengeluaran untuk melihat tren dan skor cashflow."
        : curTotals.netCashflow >= 0
          ? `Surplus ${formatRupiah(curTotals.netCashflow, { compact: true })} dengan ${curTotals.txCount} transaksi tercatat pada periode ini.`
          : `Pengeluaran melebihi pemasukan sebesar ${formatRupiah(Math.abs(curTotals.netCashflow), { compact: true })}. Tinjau pos pengeluaran utama.`,
    cashflowSummary: {
      incomeCount: curTotals.incomeCount,
      expenseCount: curTotals.expenseCount,
      elapsedDays: Math.max(
        1,
        Math.ceil(
          (Math.min(currentWindow.end.getTime(), now.getTime() + 1) -
            currentWindow.start.getTime()) /
            86_400_000,
        ),
      ),
    },
    txCount: curTotals.txCount,
  };
}
