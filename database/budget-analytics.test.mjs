import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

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
const { calculateCategorySummary } = await import("../src/utils/cashflow.ts");

const { verifyPaydayMigration, verifyPaydayChange } = await import(
  "./paydayAssertions.mjs"
);
const { withBudgetTestSchema, verifySavingExpensesAndOverbudget } =
  await import("./budgetTestHelpers.mjs");
const { verifyMultiAccountPlannerUse, verifyPlannerTxGuardsAndAllocations } =
  await import("./plannerUseAssertions.mjs");

test("Payday changes immediately in Budget, Analytics, and Home while Planner targets stay fixed", async () => {
  await withBudgetTestSchema(
    "test_ba",
    async (pool) => {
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

      await verifyPaydayMigration(pool, ownerB.householdId);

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

      await verifyPaydayChange({
        pool,
        householdId: ownerA.householdId,
        userId: ownerA.userId,
        accountId: txList1.items[0].accountId,
        initialIncome: analytics1.totalIncome,
        plannerId: planner.id,
        plannerOverview,
        now,
      });
    },
    (name) => name.endsWith(".sql") && name < "0015_payday_periods.sql",
  );
});

test("Saving expenses and overbudget categories count toward totalRealized and safeDailyLimit", async () => {
  await withBudgetTestSchema(
    "test_ba_saving",
    verifySavingExpensesAndOverbudget,
  );
});

test("Multi-account planner deposits and useHouseholdPlanner record expense without double-counting budget", async () => {
  await withBudgetTestSchema("test_ba_use", verifyMultiAccountPlannerUse);
});

test("Planner transactions reject edit/delete and reconcile accountAllocations across transfers", async () => {
  await withBudgetTestSchema(
    "test_ba_reconcile",
    verifyPlannerTxGuardsAndAllocations,
  );
});

test("calculateCategorySummary counts planner deposits in Saving while excluding planner expenses by default", () => {
  const referenceDate = new Date("2026-11-20T12:00:00+07:00");
  const txs = [
    {
      id: "tx-dep",
      title: "Setor Planner",
      merchant: "Bibit",
      amount: 300_000,
      type: "transfer",
      categoryGroup: "saving",
      subCategory: "Target Planner",
      accountId: "bank-bca",
      accountName: "BCA",
      targetAccountId: "inv-bibit",
      targetAccountName: "Bibit",
      source: "manual",
      occurredAt: "2026-11-20T16:30:00+07:00",
      displayDate: "20 Nov 2026",
      displayTime: "16:30 WIB",
      plannerId: "plan-1",
    },
    {
      id: "tx-use",
      title: "Pakai Planner",
      merchant: "Liburan",
      amount: 200_000,
      type: "expense",
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      accountId: "inv-bibit",
      accountName: "Bibit",
      source: "manual",
      occurredAt: "2026-11-20T17:00:00+07:00",
      displayDate: "20 Nov 2026",
      displayTime: "17:00 WIB",
      plannerId: "plan-1",
    },
  ];
  const limits = {
    operasional: 1_000_000,
    cicilan: 1_000_000,
    pendidikan: 1_000_000,
    saving: 1_000_000,
  };

  const budgetSummary = calculateCategorySummary(txs, limits, referenceDate);
  assert.equal(
    budgetSummary.find((item) => item.key === "saving")?.spent,
    300_000,
  );
  assert.equal(
    budgetSummary.find((item) => item.key === "operasional")?.spent,
    0,
  );

  const analyticsSummary = calculateCategorySummary(
    txs,
    limits,
    referenceDate,
    { includePlannerExpenses: true },
  );
  assert.equal(
    analyticsSummary.find((item) => item.key === "saving")?.spent,
    300_000,
  );
  assert.equal(
    analyticsSummary.find((item) => item.key === "operasional")?.spent,
    200_000,
  );
});
