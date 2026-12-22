import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import test from "node:test";
import { Pool } from "pg";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(
        new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href,
        context,
      );
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !specifier.endsWith(".ts") &&
      !specifier.endsWith(".js") &&
      !specifier.endsWith(".mjs") &&
      context.parentURL?.endsWith(".ts")
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { provisionGoogleAccount } = await import("../src/lib/googleAccount.ts");

const { saveOnboardingProgress } = await import("../src/lib/onboarding.ts");
const { completeOnboarding } = await import("../src/lib/completeOnboarding.ts");
const { queryDashboardSummary } = await import("../src/lib/dashboardQuery.ts");
const { createHouseholdAccount } = await import("../src/lib/assetsLedger.ts");
const { configureHouseholdMonthlyBudget, readHouseholdMonthlyBudget } =
  await import("../src/lib/budgetsLedger.ts");
const {
  archiveHouseholdPlanner,
  createHouseholdPlanner,
  depositHouseholdPlanner,
  readHouseholdPlannerOverview,
  updateHouseholdPlanner,
} = await import("../src/lib/plannersLedger.ts");
const { readHouseholdAnalyticsReport } = await import(
  "../src/lib/analyticsLedger.ts"
);
const { listHouseholdTransactions } = await import(
  "../src/lib/transactionsQuery.ts"
);
const { LedgerError } = await import("../src/lib/ledgerErrors.ts");
const { filterReportTransactions } = await import(
  "../src/utils/exportReport.ts"
);

test("Budget, Planner, and Analytics share household_periods and transaction-backed opening-balance parity with Home", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
    "Use a local PostgreSQL instance for this integration test.",
  );

  const connectionString = url.href;
  const schema = `test_ba_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString, connectionTimeoutMillis: 5_000 });
  const pool = new Pool({
    connectionString,
    options: `-c search_path=${schema},public`,
    connectionTimeoutMillis: 5_000,
  });
  let schemaCreated = false;

  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    await pool.query(
      await readFile("database/migrations/0001_initial_schema.sql", "utf8"),
    );
    await pool.query(
      await readFile("database/migrations/0002_period_integrity.sql", "utf8"),
    );
    await pool.query(
      await readFile(
        "database/migrations/0003_account_badge_color.sql",
        "utf8",
      ),
    );

    await pool.query(
      await readFile(
        "database/migrations/0004_debt_payment_period.sql",
        "utf8",
      ),
    );

    await pool.query(
      await readFile(
        "database/migrations/0006_monthly_budget_total_limit.sql",
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        "database/migrations/0010_debt_first_due_month.sql",
        "utf8",
      ),
    );

    const now = new Date("2026-12-19T05:00:00Z");
    const ownerA = await provisionGoogleAccount(pool, {
      subject: "ba-owner-a",
      email: "ba-a@example.test",
      fullname: "Owner A",
    });
    const ownerB = await provisionGoogleAccount(pool, {
      subject: "ba-owner-b",
      email: "ba-b@example.test",
      fullname: "Owner B",
    });
    assert.ok(ownerA.householdId);
    assert.ok(ownerB.householdId);

    const identityA = {
      userId: ownerA.userId,
      activeHouseholdId: ownerA.householdId,
    };
    let rev = 0;
    const sendA = async (command) => {
      const res = await saveOnboardingProgress(
        pool,
        identityA,
        { householdId: ownerA.householdId, revision: rev, command },
        now,
      );
      assert.equal(res.status, "saved");
      rev = res.progress.revision;
      return res.progress;
    };

    await sendA({ action: "start" });
    await sendA({
      action: "save",
      edited: { kind: "income", values: { amount: 8_000_000 } },
    });
    await sendA({
      action: "save",
      edited: {
        kind: "budget",
        values: {
          operasional: 4_800_000,
          cicilan: 1_200_000,
          pendidikan: 800_000,
          saving: 1_200_000,
        },
      },
    });
    await sendA({
      action: "save",
      edited: {
        kind: "primary_asset",
        values: { name: "Jago", balance: 950_000 },
      },
    });
    await sendA({
      action: "save",
      edited: {
        kind: "first_expense",
        values: {
          title: "Makan siang",
          date: "2026-12-19",
          categoryGroup: "operasional",
          amount: 50_000,
          includedInBalance: true,
        },
      },
    });

    const completed = await completeOnboarding(
      pool,
      identityA,
      {
        householdId: ownerA.householdId,
        revision: rev,
        command: { action: "complete", values: { email: "" } },
      },
      now,
    );
    assert.equal(completed.status, "completed");

    const home1 = await queryDashboardSummary(
      pool,
      ownerA.householdId,
      ownerA.userId,
      "month",
      now,
    );
    const txList1 = await listHouseholdTransactions(
      pool,
      ownerA.householdId,
      {},
      now,
    );
    const budget1 = await readHouseholdMonthlyBudget(
      pool,
      ownerA.householdId,
      now,
    );
    const analytics1 = await readHouseholdAnalyticsReport(
      pool,
      ownerA.householdId,
      "month",
      0,
      now,
    );

    assert.equal(txList1.totalIncome, 1_000_000);
    assert.equal(home1.totalIncome, 1_000_000);
    assert.equal(budget1.monthlyIncome, 1_000_000);
    assert.equal(analytics1.totalIncome, 1_000_000);
    assert.equal(home1.totalExpense, 50_000);
    assert.equal(analytics1.totalExpense, 50_000);
    assert.equal(home1.netCashflow, 950_000);
    assert.equal(analytics1.netCashflow, 950_000);
    const window = analytics1.transactionWindow;
    assert.ok(window);
    const outsideReport = [
      {
        ...txList1.items[0],
        occurredAt: new Date(Date.parse(window.startsAt) - 1).toISOString(),
      },
      { ...txList1.items[0], occurredAt: window.endsAt },
      {
        ...txList1.items[0],
        occurredAt: new Date(now.getTime() + 1).toISOString(),
      },
    ];
    assert.deepEqual(
      filterReportTransactions(
        [...txList1.items, ...outsideReport],
        analytics1,
      ),
      txList1.items,
    );
    assert.equal(
      budget1.categories.find((c) => c.key === "operasional")?.spent,
      50_000,
    );

    const budget2 = await configureHouseholdMonthlyBudget(
      pool,
      ownerA.householdId,
      {
        totalLimit: 8_000_000,
        operasional: 5_000_000,
        cicilan: 1_000_000,
        pendidikan: 500_000,
        saving: 1_500_000,
      },
      now,
    );
    assert.equal(
      budget2.categories.find((c) => c.key === "saving")?.limit,
      1_500_000,
    );
    assert.equal(budget2.totalLimit, 8_000_000);
    const adjusted = await configureHouseholdMonthlyBudget(
      pool,
      ownerA.householdId,
      {
        totalLimit: 8_000_000,
        operasional: 6_000_000,
        cicilan: 1_000_000,
        pendidikan: 500_000,
        saving: 1_500_000,
      },
      now,
    );
    assert.equal(adjusted.totalLimit, 8_000_000);
    assert.equal(
      adjusted.categories.reduce((sum, category) => sum + category.limit, 0),
      9_000_000,
    );
    const home2 = await queryDashboardSummary(
      pool,
      ownerA.householdId,
      ownerA.userId,
      "month",
      now,
    );
    assert.equal(
      home2.categories.find((c) => c.key === "saving")?.limit,
      1_500_000,
    );

    const { rows: accRows } = await pool.query(
      "SELECT id FROM accounts WHERE household_id = $1",
      [ownerA.householdId],
    );
    const jagoId = accRows[0].id;
    const bibit = await createHouseholdAccount(
      pool,
      ownerA.householdId,
      {
        kind: "investment",
        name: "Bibit",
        shortCode: "BB",
        subtitle: "Reksa Dana",
        badgeColor: "green",
        balance: 0,
        includeInNetWorth: true,
      },
      now,
    );

    const planner = await createHouseholdPlanner(
      pool,
      ownerA.householdId,
      {
        name: "Dana Liburan",
        description: "Liburan keluarga akhir tahun",
        iconKey: "plane",
        targetAmount: 2_000_000,
        monthsRemaining: 6,
        targetMonthLabel: "Jun 2027",
        note: "Prioritas 1",
      },
      now,
    );

    await assert.rejects(
      () =>
        updateHouseholdPlanner(
          pool,
          ownerB.householdId,
          planner.id,
          {
            name: "Hack",
            description: "Cross",
            iconKey: "plane",
            targetAmount: 500_000,
            monthsRemaining: 2,
            targetMonthLabel: "Feb 2027",
          },
          now,
        ),
      (err) => err instanceof LedgerError && err.status === 404,
    );

    const deposited = await depositHouseholdPlanner(
      pool,
      ownerA.householdId,
      ownerA.userId,
      planner.id,
      {
        amount: 300_000,
        sourceAccountId: jagoId,
        targetAccountId: bibit.id,
      },
      now,
    );
    assert.equal(deposited.planner.currentAmount, 300_000);
    assert.equal(deposited.transaction.categoryGroup, "saving");

    const plannerOverview = await readHouseholdPlannerOverview(
      pool,
      ownerA.householdId,
      now,
    );
    assert.equal(plannerOverview.savingRealized, 300_000);
    assert.equal(plannerOverview.savingLimit, 1_500_000);
    assert.equal(plannerOverview.savingAvailableQuota, 1_200_000);

    const home3 = await queryDashboardSummary(
      pool,
      ownerA.householdId,
      ownerA.userId,
      "month",
      now,
    );
    assert.equal(
      home3.categories.find((c) => c.key === "saving")?.spent,
      300_000,
    );

    await archiveHouseholdPlanner(pool, ownerA.householdId, planner.id);
    const plannerOverviewAfterArchive = await readHouseholdPlannerOverview(
      pool,
      ownerA.householdId,
      now,
    );
    assert.equal(plannerOverviewAfterArchive.planners.length, 0);

    for (const p of ["day", "week", "month", "year"]) {
      const report = await readHouseholdAnalyticsReport(
        pool,
        ownerA.householdId,
        p,
        0,
        now,
      );
      assert.ok(report.points.length >= 4);
      assert.ok(report.barPoints.length >= 4);
      assert.ok(!Number.isNaN(report.netCashflow));
    }

    const prevMonth = await readHouseholdAnalyticsReport(
      pool,
      ownerA.householdId,
      "month",
      -1,
      now,
    );
    assert.equal(prevMonth.totalIncome, 0);
    assert.equal(prevMonth.canGoNext, true);
  } finally {
    await pool.end();
    if (schemaCreated) {
      await admin
        .query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
        .catch(() => undefined);
    }
    await admin.end();
  }
});
