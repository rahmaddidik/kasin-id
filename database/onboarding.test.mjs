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

const { readOnboardingContext, saveOnboardingProgress } = await import(
  "../src/lib/onboarding.ts"
);
const { queryDashboardSummary } = await import("../src/lib/dashboardQuery.ts");
const { readHouseholdSettings, updateUserPrivacyMasked } = await import(
  "../src/lib/householdSettings.ts"
);
const { formatCashflowStatusPill } = await import("../src/utils/cashflow.ts");

test("budget percentage recalculates only the edited allocation", async () => {
  const { onboardingAmountFromPercent, recommendOnboardingBudget } =
    await import("../src/utils/onboarding.ts");
  const income = 8_000_000;
  const initial = recommendOnboardingBudget(income);
  const operasional = onboardingAmountFromPercent(income, "55");
  assert.equal(operasional, 4_400_000);
  const adjusted = { ...initial, operasional };
  assert.equal(
    income -
      Object.values(adjusted).reduce((total, amount) => total + amount, 0),
    400_000,
  );
  assert.equal(onboardingAmountFromPercent(income, "55,5"), 4_440_000);
  assert.equal(onboardingAmountFromPercent(income, "55.5"), 4_440_000);
  assert.equal(onboardingAmountFromPercent(income, ""), 0);
  assert.equal(onboardingAmountFromPercent(income, "55,52"), null);
  assert.equal(onboardingAmountFromPercent(101, "50"), 51);
});

test("onboarding resumes a saved draft and rejects stale or unauthorized updates", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgresql://rumta:rumta_local@127.0.0.1:5432/rumta",
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));

  const schema = `test_onboarding_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({
    connectionString: url.href,
    connectionTimeoutMillis: 5_000,
  });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
    connectionTimeoutMillis: 5_000,
  });
  let schemaCreated = false;
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    await pool.query(
      await readFile(
        new URL("./migrations/0001_initial_schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        new URL("./migrations/0004_debt_payment_period.sql", import.meta.url),
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        new URL(
          "./migrations/0006_monthly_budget_total_limit.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await pool.query(
      await readFile(
        new URL("./migrations/0010_debt_first_due_month.sql", import.meta.url),
        "utf8",
      ),
    );
    const owner = await provisionGoogleAccount(pool, {
      subject: "onboarding-owner",
      fullname: "Owner",
      email: "owner@example.test",
    });
    const anotherOwner = await provisionGoogleAccount(pool, {
      subject: "another-onboarding-owner",
      fullname: "Another Owner",
      email: "other@example.test",
    });
    const identity = {
      userId: owner.userId,
      activeHouseholdId: owner.householdId,
    };
    const now = new Date("2026-12-19T03:00:00.000Z");
    const send = (revision, command) =>
      saveOnboardingProgress(
        pool,
        identity,
        { householdId: owner.householdId, revision, command },
        now,
      );

    const initial = await readOnboardingContext(pool, identity);
    assert.equal(initial.progress.step, "introduction");
    assert.deepEqual(await send(0, { action: "skip" }), {
      status: "error",
      message: "Aksi ini tidak tersedia pada langkah sekarang.",
    });
    assert.equal((await send(0, { action: "start" })).progress.step, "income");

    const results = await Promise.all([
      send(1, { action: "skip" }),
      send(1, { action: "skip" }),
    ]);
    assert.deepEqual(results.map((result) => result.status).sort(), [
      "conflict",
      "saved",
    ]);
    const resumed = await readOnboardingContext(pool, identity);
    assert.equal(resumed.progress.step, "budget");
    assert.equal(resumed.progress.revision, 2);
    assert.equal(resumed.progress.draft.income, null);
    assert.equal((await send(2, { action: "recommend" })).status, "error");

    assert.equal((await send(2, { action: "back" })).progress.step, "income");
    assert.equal(
      (
        await send(3, {
          action: "save",
          edited: { kind: "income", values: { monthlyIncome: 8_000_001 } },
        })
      ).progress.step,
      "budget",
    );
    assert.deepEqual(
      await send(4, {
        action: "save",
        edited: {
          kind: "budget",
          values: {
            operasional: 6_390_001,
            cicilan: 1_200_000,
            pendidikan: 800_000,
            saving: 1_200_000,
          },
        },
      }),
      { status: "error", message: "Melebihi pendapatan Rp 1.590.000" },
    );
    const afterRejectedBudget = await readOnboardingContext(pool, identity);
    assert.equal(afterRejectedBudget.progress.revision, 4);
    assert.equal(afterRejectedBudget.progress.step, "budget");
    const budget = await send(4, { action: "recommend" });
    assert.deepEqual(budget.progress.draft.budget.limits, {
      operasional: 4_800_001,
      cicilan: 1_200_000,
      pendidikan: 800_000,
      saving: 1_200_000,
    });
    assert.equal((await send(5, { action: "skip" })).status, "error");

    const asset = await send(5, {
      action: "save",
      edited: {
        kind: "primary_asset",
        values: { name: "BNI", balance: 950_000 },
      },
    });
    assert.equal(asset.progress.step, "first_expense");
    assert.equal(asset.progress.draft.asset.reportedAt, now.toISOString());
    const expense = {
      title: "Makan siang",
      date: "2026-12-19",
      categoryGroup: "operasional",
      amount: 50_000,
      includedInBalance: true,
    };
    assert.equal(
      (
        await send(6, {
          action: "save",
          edited: {
            kind: "first_expense",
            values: { ...expense, amount: 950_001, includedInBalance: false },
          },
        })
      ).status,
      "error",
    );
    assert.equal(
      (
        await send(6, {
          action: "save",
          edited: { kind: "first_expense", values: expense },
        })
      ).progress.step,
      "invite",
    );
    assert.equal(
      (
        await send(7, {
          action: "save",
          edited: { kind: "invite", values: { email: "Family@example.test" } },
        })
      ).progress.draft.invite.email,
      "family@example.test",
    );
    assert.equal(
      (await send(8, { action: "skip" })).progress.draft.invite,
      null,
    );

    const other = await saveOnboardingProgress(
      pool,
      { userId: anotherOwner.userId, activeHouseholdId: owner.householdId },
      {
        householdId: owner.householdId,
        revision: 0,
        command: { action: "start" },
      },
    );
    assert.equal(other.status, "redirect");

    await pool.query(
      "INSERT INTO household_members (id, user_id, household_id, role) VALUES ($1, $2, $3, 'member')",
      [randomUUID(), anotherOwner.userId, owner.householdId],
    );
    const memberIdentity = {
      userId: anotherOwner.userId,
      activeHouseholdId: owner.householdId,
    };
    assert.equal(
      (await readOnboardingContext(pool, memberIdentity)).role,
      "member",
    );
    assert.equal(
      (
        await saveOnboardingProgress(pool, memberIdentity, {
          householdId: owner.householdId,
          revision: 9,
          command: { action: "back" },
        })
      ).status,
      "redirect",
    );

    const persisted = await readOnboardingContext(pool, identity);
    assert.equal(persisted.completed, false);
    assert.equal(persisted.progress.revision, 9);
    assert.equal(persisted.progress.draft.expense.amount, 50_000);
    const {
      rows: [counts],
    } = await pool.query(`
      SELECT
        (SELECT count(*)::int FROM accounts) AS assets,
        (SELECT count(*)::int FROM transactions) AS transactions,
        (SELECT count(*)::int FROM monthly_budgets) AS budgets,
        (SELECT count(*)::int FROM household_invitations) AS invitations
    `);
    assert.deepEqual(counts, {
      assets: 0,
      transactions: 0,
      budgets: 0,
      invitations: 0,
    });

    const { completeOnboarding } = await import(
      "../src/lib/completeOnboarding.ts"
    );
    const request = {
      householdId: owner.householdId,
      revision: 9,
      command: { action: "complete", values: { email: "family@example.test" } },
    };

    assert.deepEqual(
      await completeOnboarding(pool, memberIdentity, request, now),
      { status: "redirect" },
    );
    assert.deepEqual(
      await completeOnboarding(
        pool,
        identity,
        request,
        new Date("2027-01-01T00:00:00Z"),
      ),
      {
        status: "error",
        message:
          "Periode budget sudah berganti. Kembali ke langkah Budget untuk meninjau alokasinya.",
      },
    );
    assert.deepEqual(
      await Promise.all([
        completeOnboarding(pool, identity, request, now),
        completeOnboarding(pool, identity, request, now),
      ]),
      [{ status: "completed" }, { status: "completed" }],
    );
    const {
      rows: [committed],
    } = await pool.query(`
      SELECT
        (SELECT count(*)::int FROM accounts) AS assets,
        (SELECT balance::int FROM accounts WHERE kind = 'other') AS balance,
        (SELECT opening_balance::int FROM accounts) AS opening,
        (SELECT count(*)::int FROM transactions WHERE type = 'expense') AS expenses,
        (SELECT count(*)::int FROM transactions WHERE type = 'income') AS income,
        (SELECT count(*)::int FROM monthly_budgets) AS budgets,
        (SELECT count(*)::int FROM household_periods) AS periods,
        (SELECT count(*)::int FROM household_invitations WHERE delivery_status = 'pending') AS invitations
    `);
    assert.deepEqual(committed, {
      assets: 1,
      balance: 950_000,
      opening: 0,
      expenses: 1,
      income: 1,
      budgets: 4,
      periods: 1,
      invitations: 1,
    });
    const {
      rows: [openingIncomeRow],
    } = await pool.query(
      `SELECT title, amount::int, sub_category FROM transactions WHERE household_id = $1 AND type = 'income'`,
      [owner.householdId],
    );
    assert.deepEqual(openingIncomeRow, {
      title: "Saldo Awal · BNI",
      amount: 1_000_000,
      sub_category: "Saldo Awal",
    });

    await pool.query(
      `UPDATE household_onboarding SET next_step = 'invite',
      draft_data = '{"asset":{"name":"Dompet","balance":100000,"reportedAt":"2026-12-19T03:00:00.000Z"},"expense":{"title":"","date":"2026-12-19","categoryGroup":"operasional","amount":50000,"includedInBalance":false}}'
      WHERE household_id = $1`,
      [anotherOwner.householdId],
    );
    assert.deepEqual(
      await completeOnboarding(
        pool,
        { userId: anotherOwner.userId },
        {
          householdId: anotherOwner.householdId,
          revision: 0,
          command: { action: "complete", values: { email: "" } },
        },
        now,
      ),
      { status: "completed" },
    );
    const {
      rows: [skipResult],
    } = await pool.query(
      `
      SELECT balance::int, (SELECT count(*)::int FROM household_invitations WHERE household_id = $1) AS invitations
      FROM accounts WHERE household_id = $1
    `,
      [anotherOwner.householdId],
    );
    assert.deepEqual(skipResult, { balance: 50_000, invitations: 0 });
    const completed = await readOnboardingContext(pool, identity);
    assert.equal(completed.completed, true);
    assert.equal(completed.progress, null);
    assert.equal((await send(9, { action: "back" })).status, "redirect");

    const includedSummary = await queryDashboardSummary(
      pool,
      owner.householdId,
      owner.userId,
      "month",
      now,
    );
    assert.equal(includedSummary.totalIncome, 1_000_000);
    assert.equal(includedSummary.totalExpense, 50_000);
    assert.equal(includedSummary.netCashflow, 950_000);
    assert.equal(includedSummary.surplusPercent, 95);
    assert.equal(includedSummary.totalAssets, 950_000);
    assert.equal(includedSummary.privacyMasked, false);

    const excludedSummary = await queryDashboardSummary(
      pool,
      anotherOwner.householdId,
      anotherOwner.userId,
      "month",
      now,
    );
    assert.equal(excludedSummary.totalIncome, 100_000);
    assert.equal(excludedSummary.totalExpense, 50_000);
    assert.equal(excludedSummary.netCashflow, 50_000);
    assert.equal(excludedSummary.surplusPercent, 50);
    assert.equal(excludedSummary.totalAssets, 50_000);

    const daySummary = await queryDashboardSummary(
      pool,
      owner.householdId,
      owner.userId,
      "day",
      now,
    );
    assert.equal(daySummary.totalIncome, 1_000_000);
    assert.equal(daySummary.totalExpense, 50_000);
    assert.equal(daySummary.netCashflow, 950_000);
    assert.equal(daySummary.surplusPercent, 95);
    assert.deepEqual(formatCashflowStatusPill(-50_000, 0, 0), {
      label: "Defisit",
      tone: "error",
    });
    assert.deepEqual(formatCashflowStatusPill(0, 0, 0), {
      label: "Seimbang",
      tone: "neutral",
    });

    const updatedSettings = await updateUserPrivacyMasked(
      pool,
      owner.householdId,
      owner.userId,
      true,
    );
    assert.equal(updatedSettings?.privacyMasked, true);
    const persistedSettings = await readHouseholdSettings(
      pool,
      owner.householdId,
      owner.userId,
    );
    assert.equal(persistedSettings?.privacyMasked, true);
    const maskedSummary = await queryDashboardSummary(
      pool,
      owner.householdId,
      owner.userId,
      "month",
      now,
    );
    assert.equal(maskedSummary.privacyMasked, true);
  } finally {
    await pool.end();
    try {
      if (schemaCreated) await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
    } finally {
      await admin.end();
    }
  }
});
