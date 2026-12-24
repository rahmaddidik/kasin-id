import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { readHouseholdAnalyticsReport } from "../src/lib/analyticsLedger.ts";
import { readHouseholdMonthlyBudget } from "../src/lib/budgetsLedger.ts";
import { readDashboardInsightFacts } from "../src/lib/dashboardInsightFacts.ts";
import { queryDashboardSummary } from "../src/lib/dashboardQuery.ts";
import { updateHouseholdDetails } from "../src/lib/householdSettings.ts";
import {
  archiveHouseholdPlanner,
  readHouseholdPlannerOverview,
} from "../src/lib/plannersLedger.ts";
import { createHouseholdManualTransaction } from "../src/lib/transactionsLedger.ts";

export async function verifyPaydayMigration(pool, householdId) {
  const legacyPeriodId = randomUUID();
  await pool.query("UPDATE households SET cutoff_day = 25 WHERE id = $1", [
    householdId,
  ]);
  await pool.query(
    `INSERT INTO household_periods (id, household_id, starts_at, ends_at, timezone, budget_total_limit)
     VALUES ($1, $2, '2024-12-01T00:00:00+07:00', '2025-01-01T00:00:00+07:00', 'Asia/Jakarta', 1000000)`,
    [legacyPeriodId, householdId],
  );
  await pool.query(
    `INSERT INTO monthly_budgets (id, period_id, category_group, limit_amount)
     VALUES ($1, $2, 'operasional', 800000)`,
    [randomUUID(), legacyPeriodId],
  );
  await pool.query(
    await readFile("database/migrations/0015_payday_periods.sql", "utf8"),
  );
  const migrated = await readHouseholdMonthlyBudget(
    pool,
    householdId,
    new Date("2024-12-19T05:00:00Z"),
  );
  assert.equal(migrated.periodLabel, "25 Nov – 24 Des 2024");
  assert.equal(migrated.totalLimit, 1_000_000);
  assert.equal(
    migrated.categories.find((item) => item.key === "operasional").limit,
    800_000,
  );
}

export async function verifyPaydayChange({
  pool,
  householdId,
  userId,
  accountId,
  initialIncome,
  plannerId,
  plannerOverview,
  now,
}) {
  await createHouseholdManualTransaction(
    pool,
    householdId,
    userId,
    {
      type: "income",
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      amount: 5_000,
      accountId: accountId,
      occurredAt: "2026-11-25T00:00:00+07:00",
    },
    now,
  );
  const currentLimit = (
    await readHouseholdMonthlyBudget(pool, householdId, now)
  ).totalLimit;
  await updateHouseholdDetails(
    pool,
    householdId,
    userId,
    { cutoffDay: 25 },
    now,
  );
  const payday = await readHouseholdAnalyticsReport(
    pool,
    householdId,
    "month",
    0,
    now,
  );
  const home = await queryDashboardSummary(
    pool,
    householdId,
    userId,
    "month",
    now,
  );
  const budget = await readHouseholdMonthlyBudget(pool, householdId, now);
  assert.equal(payday.periodTitle, "25 Nov – 24 Des 2026");
  assert.equal(
    payday.points[0].dateRange.replaceAll("\u2009", ""),
    "25 Nov–1 Des 2026",
  );
  assert.equal(payday.totalIncome, initialIncome + 5_000);
  assert.equal(home.totalIncome, payday.totalIncome);
  assert.equal(budget.monthlyIncome, payday.totalIncome);
  assert.equal(budget.periodLabel, payday.periodTitle);
  assert.equal(budget.totalLimit, currentLimit);
  assert.equal(
    budget.categories.find((item) => item.key === "saving").limit,
    plannerOverview.savingLimit,
  );
  assert.deepEqual(
    (await readHouseholdPlannerOverview(pool, householdId, now)).planners,
    plannerOverview.planners,
  );
  const insightClient = await pool.connect();
  try {
    const facts = await readDashboardInsightFacts(
      insightClient,
      householdId,
      "month",
      now,
    );
    assert.equal(facts.window.period_key, "2026-11-25");
    assert.equal(
      facts.window.starts_at.toISOString(),
      payday.transactionWindow.startsAt,
    );
  } finally {
    insightClient.release();
  }

  await archiveHouseholdPlanner(pool, householdId, plannerId);
  assert.equal(
    (await readHouseholdPlannerOverview(pool, householdId, now)).planners
      .length,
    0,
  );

  await updateHouseholdDetails(
    pool,
    householdId,
    userId,
    { cutoffDay: 5 },
    now,
  );
  const january = new Date("2027-01-12T00:00:00+07:00");
  for (const [amount, occurredAt] of [
    [3_000, "2027-01-04T23:59:59+07:00"],
    [1_000, "2027-01-11T23:59:59+07:00"],
    [2_000, january.toISOString()],
  ]) {
    await createHouseholdManualTransaction(
      pool,
      householdId,
      userId,
      {
        type: "income",
        categoryGroup: "operasional",
        subCategory: "Lainnya",
        amount,
        accountId: accountId,
        occurredAt,
      },
      january,
    );
  }
  const januaryReport = await readHouseholdAnalyticsReport(
    pool,
    householdId,
    "month",
    0,
    january,
  );
  assert.equal(
    januaryReport.transactionWindow.startsAt,
    "2027-01-04T17:00:00.000Z",
  );
  assert.equal(januaryReport.points[0].dateRange, "5–11 Jan 2027");
  assert.equal(januaryReport.points[0].current, 1_000);
  assert.equal(januaryReport.points[0].baselineDateRange, "5–11 Des 2026");
  assert.equal(januaryReport.totalIncome, 3_000);
  assert.equal(januaryReport.points[1].current, 3_000);
  assert.equal(januaryReport.points[1].isCurrentCheckpoint, true);
  assert.equal(januaryReport.points[2].current, null);
  assert.equal(januaryReport.barPoints[1].income, 2_000);
  assert.equal(januaryReport.barPoints[1].dateRange, "12–18 Jan 2027");
  assert.match(januaryReport.points[3].dateRange, /^26 Jan.*4 Feb 2027$/);

  const december = await readHouseholdAnalyticsReport(
    pool,
    householdId,
    "month",
    -1,
    january,
  );
  assert.equal(december.transactionWindow.startsAt, "2026-12-04T17:00:00.000Z");
  assert.equal(december.points[0].dateRange, "5–11 Des 2026");
}
