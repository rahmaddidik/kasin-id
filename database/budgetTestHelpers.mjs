import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { Pool } from "pg";
import { readHouseholdAnalyticsReport } from "../src/lib/analyticsLedger.ts";
import { createHouseholdAccount } from "../src/lib/assetsLedger.ts";
import {
  configureHouseholdMonthlyBudget,
  readHouseholdMonthlyBudget,
} from "../src/lib/budgetsLedger.ts";
import { provisionGoogleAccount } from "../src/lib/googleAccount.ts";
import {
  createHouseholdPlanner,
  depositHouseholdPlanner,
  readHouseholdPlannerOverview,
} from "../src/lib/plannersLedger.ts";
import { createHouseholdManualTransaction } from "../src/lib/transactionsLedger.ts";
import { formatRupiah } from "../src/utils/formatCurrency.ts";

export async function withBudgetTestSchema(
  prefix,
  fn,
  migrationFilter = (name) => name.endsWith(".sql"),
) {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
    "Use a local PostgreSQL instance for this integration test.",
  );

  const connectionString = url.href;
  const schema = `${prefix}_${randomUUID().replaceAll("-", "")}`;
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
    for (const file of (await readdir("database/migrations"))
      .filter(migrationFilter)
      .sort()) {
      await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
    }
    await fn(pool);
  } finally {
    await pool.end();
    if (schemaCreated) {
      await admin
        .query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
        .catch(() => undefined);
    }
    await admin.end();
  }
}

export async function setupMultiAccountPlannerFixture(
  pool,
  subjectPrefix,
  now,
) {
  const owner = await provisionGoogleAccount(pool, {
    subject: `${subjectPrefix}-owner`,
    email: `${subjectPrefix}@example.test`,
    fullname: "Planner Use Owner",
  });
  assert.ok(owner.householdId);
  const bca = await createHouseholdAccount(
    pool,
    owner.householdId,
    {
      kind: "bank",
      name: "BCA",
      shortCode: "BC",
      subtitle: "Rekening Utama",
      badgeColor: "blue",
      balance: 25_000_000,
      includeInNetWorth: true,
    },
    now,
  );
  const bibit = await createHouseholdAccount(
    pool,
    owner.householdId,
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
  const mandiriDidik = await createHouseholdAccount(
    pool,
    owner.householdId,
    {
      kind: "bank",
      name: "Mandiri Didik",
      shortCode: "MD",
      subtitle: "Tabungan Pendidikan",
      badgeColor: "amber",
      balance: 0,
      includeInNetWorth: true,
    },
    now,
  );
  return { owner, bca, bibit, mandiriDidik };
}

export async function verifySavingExpensesAndOverbudget(pool) {
  const now = new Date("2026-12-20T05:00:00Z");
  const owner = await provisionGoogleAccount(pool, {
    subject: "ba-saving-owner",
    email: "ba-saving@example.test",
    fullname: "Saving Owner",
  });
  assert.ok(owner.householdId);

  const primaryAccount = await createHouseholdAccount(
    pool,
    owner.householdId,
    {
      kind: "bank",
      name: "BCA",
      shortCode: "BC",
      subtitle: "Rekening Utama",
      badgeColor: "blue",
      balance: 25_000_000,
      includeInNetWorth: true,
    },
    now,
  );
  const savingAccount = await createHouseholdAccount(
    pool,
    owner.householdId,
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
    owner.householdId,
    {
      name: "Dana Darurat",
      description: "Cadangan keluarga",
      iconKey: "plane",
      targetAmount: 10_000_000,
      monthsRemaining: 10,
      targetMonthLabel: "Okt 2027",
    },
    now,
  );

  await configureHouseholdMonthlyBudget(
    pool,
    owner.householdId,
    {
      totalLimit: 15_000_000,
      operasional: 6_000_000,
      cicilan: 5_000_000,
      pendidikan: 2_000_000,
      saving: 3_000_000,
    },
    now,
  );

  const manualTxs = [
    {
      type: "income",
      amount: 20_000_000,
      categoryGroup: "saving",
      subCategory: "Gaji",
      occurredAt: "2026-12-05T09:00:00+07:00",
    },
    {
      type: "expense",
      amount: 5_000_000,
      categoryGroup: "operasional",
      subCategory: "Groceries",
      occurredAt: "2026-12-10T10:00:00+07:00",
    },
    {
      type: "expense",
      amount: 5_500_000,
      categoryGroup: "cicilan",
      subCategory: "Bank",
      occurredAt: "2026-12-11T10:00:00+07:00",
    },
    {
      type: "expense",
      amount: 1_500_000,
      categoryGroup: "pendidikan",
      subCategory: "SPP Sekolah",
      occurredAt: "2026-12-12T10:00:00+07:00",
    },
    {
      type: "expense",
      amount: 250_000,
      categoryGroup: "saving",
      subCategory: "Lainnya",
      occurredAt: "2026-12-13T10:00:00+07:00",
      note: "Arisan",
    },
  ];
  for (const tx of manualTxs) {
    await createHouseholdManualTransaction(
      pool,
      owner.householdId,
      owner.userId,
      { ...tx, accountId: primaryAccount.id },
      now,
    );
  }
  await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    {
      amount: 750_000,
      sourceAccountId: primaryAccount.id,
      targetAccountId: savingAccount.id,
    },
    now,
  );

  const budget = await readHouseholdMonthlyBudget(pool, owner.householdId, now);
  assert.equal(
    budget.categories.find((c) => c.key === "saving")?.spent,
    1_000_000,
  );
  assert.equal(budget.totalRealized, 13_000_000);
  assert.equal(budget.totalLimit, 15_000_000);
  assert.equal(
    budget.safeDailyLimit,
    Math.round((15_000_000 - 13_000_000) / budget.remainingDays),
  );

  const plannerOverview = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  assert.equal(plannerOverview.savingRealized, 1_000_000);
  assert.equal(plannerOverview.savingAvailableQuota, 2_000_000);

  const analytics = await readHouseholdAnalyticsReport(
    pool,
    owner.householdId,
    "month",
    0,
    now,
  );
  assert.equal(
    analytics.categoryComparisons.find((c) => c.key === "saving")?.amountLabel,
    formatRupiah(1_000_000, { compact: true }),
  );

  await createHouseholdManualTransaction(
    pool,
    owner.householdId,
    owner.userId,
    {
      type: "expense",
      amount: 2_500_000,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      accountId: primaryAccount.id,
      occurredAt: "2026-12-14T10:00:00+07:00",
    },
    now,
  );
  const budgetAfterOver = await readHouseholdMonthlyBudget(
    pool,
    owner.householdId,
    now,
  );
  assert.equal(budgetAfterOver.totalRealized, 15_500_000);
  assert.equal(budgetAfterOver.safeDailyLimit, 0);
}
