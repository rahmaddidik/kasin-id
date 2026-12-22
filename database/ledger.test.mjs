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
const {
  archiveHouseholdAccount,
  createHouseholdAccount,
  readAssetOverview,
  transferHouseholdAssets,
  updateHouseholdAccount,
} = await import("../src/lib/assetsLedger.ts");
const {
  createHouseholdManualTransaction,
  deleteHouseholdTransaction,
  listHouseholdTransactions,
  readHouseholdTransaction,
  updateHouseholdTransaction,
} = await import("../src/lib/transactionsLedger.ts");
const { LedgerError } = await import("../src/lib/ledgerErrors.ts");

test("PostgreSQL ledger isolates households and handles assets, manual transactions, and included opening expense", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
    "Use a local PostgreSQL instance for this integration test.",
  );

  const connectionString = url.href;
  const schema = `test_ledger_${randomUUID().replaceAll("-", "")}`;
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
      subject: "ledger-owner-a",
      email: "owner-a@example.test",
      fullname: "Owner A",
    });
    const ownerB = await provisionGoogleAccount(pool, {
      subject: "ledger-owner-b",
      email: "owner-b@example.test",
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
    await sendA({ action: "skip" });
    await sendA({ action: "skip" });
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

    const overview1 = await readAssetOverview(pool, ownerA.householdId);
    assert.equal(overview1.totalNetWorth, 950_000);
    assert.equal(overview1.otherTotal, 950_000);
    assert.equal(overview1.accounts.length, 1);
    const jagoId = overview1.accounts[0].id;

    const bca = await createHouseholdAccount(
      pool,
      ownerA.householdId,
      {
        kind: "bank",
        name: "Bank BCA",
        shortCode: "BCA",
        subtitle: "",
        badgeColor: "purple",
        balance: 500_000,
        includeInNetWorth: true,
      },
      now,
    );
    assert.equal(bca.subtitle, "");
    assert.equal(bca.badgeColor, "purple");

    const updatedJago = await updateHouseholdAccount(
      pool,
      ownerA.householdId,
      jagoId,
      {
        kind: "bank",
        name: "Bank Jago",
        shortCode: "JG",
        subtitle: "Rekening Utama",
        badgeColor: "amber",
        balance: 950_000,
        includeInNetWorth: true,
      },
    );
    assert.equal(updatedJago.kind, "bank");
    assert.equal(updatedJago.badgeColor, "amber");

    const overview2 = await readAssetOverview(pool, ownerA.householdId);
    assert.equal(overview2.totalNetWorth, 1_450_000);
    assert.equal(overview2.bankTotal, 1_450_000);
    assert.equal(overview2.otherTotal, 0);
    assert.equal(
      overview2.accounts.find((a) => a.id === bca.id)?.badgeColor,
      "purple",
    );
    assert.equal(
      overview2.accounts.find((a) => a.id === jagoId)?.badgeColor,
      "amber",
    );

    await assert.rejects(
      () =>
        pool.query("UPDATE accounts SET badge_color = 'neon' WHERE id = $1", [
          bca.id,
        ]),
      /accounts_badge_color_valid/,
    );

    const accountB = await createHouseholdAccount(
      pool,
      ownerB.householdId,
      {
        kind: "cash",
        name: "Dompet B",
        shortCode: "DB",
        subtitle: "",
        balance: 300_000,
        includeInNetWorth: true,
      },
      now,
    );

    await assert.rejects(
      () =>
        createHouseholdManualTransaction(
          pool,
          ownerA.householdId,
          ownerA.userId,
          {
            type: "expense",
            amount: 10_000,
            categoryGroup: "operasional",
            subCategory: "Makan & Minuman",
            accountId: accountB.id,
            occurredAt: "2026-12-19T12:00:00+07:00",
          },
          now,
        ),
      (err) => err instanceof LedgerError && err.status === 404,
    );

    await assert.rejects(
      () =>
        createHouseholdManualTransaction(
          pool,
          ownerA.householdId,
          ownerA.userId,
          {
            type: "expense",
            amount: 5_000_000,
            categoryGroup: "operasional",
            subCategory: "Makan & Minuman",
            accountId: jagoId,
            occurredAt: "2026-12-19T12:00:00+07:00",
          },
          now,
        ),
      (err) => err instanceof LedgerError && err.status === 400,
    );

    await pool.query(
      "INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1,$2,$3,'member')",
      [randomUUID(), ownerA.householdId, ownerB.userId],
    );
    const manualExp = await createHouseholdManualTransaction(
      pool,
      ownerA.householdId,
      ownerB.userId,
      {
        type: "expense",
        amount: 150_000,
        categoryGroup: "operasional",
        subCategory: "Groceries",
        accountId: jagoId,
        occurredAt: "2026-12-19T12:00:00+07:00",
        note: "Belanja sayur",
      },
      now,
    );
    assert.equal(manualExp.title, "Belanja sayur");
    assert.equal(manualExp.createdByName, "Owner B");

    const manualInc = await createHouseholdManualTransaction(
      pool,
      ownerA.householdId,
      ownerA.userId,
      {
        type: "income",
        amount: 200_000,
        categoryGroup: "saving",
        subCategory: "Bonus",
        accountId: bca.id,
        occurredAt: "2026-12-19T11:50:00+07:00",
        note: "Cashback",
      },
      now,
    );
    assert.equal(manualInc.type, "income");

    const transferTx = await transferHouseholdAssets(
      pool,
      ownerA.householdId,
      ownerA.userId,
      {
        fromAccountId: bca.id,
        toAccountId: jagoId,
        amount: 100_000,
        note: "Top up",
      },
      now,
    );
    assert.equal(transferTx.type, "transfer");

    const listAll = await listHouseholdTransactions(
      pool,
      ownerA.householdId,
      {},
      now,
    );
    assert.equal(listAll.totalCount, 6);
    assert.equal(listAll.totalIncome, 1_700_000);
    assert.equal(listAll.totalExpense, 200_000);

    const summaryBeforeEdit = await queryDashboardSummary(
      pool,
      ownerA.householdId,
      ownerA.userId,
      "month",
      now,
    );
    assert.equal(summaryBeforeEdit.totalIncome, listAll.totalIncome);
    assert.equal(summaryBeforeEdit.totalExpense, listAll.totalExpense);

    const openingIncomeTx = listAll.items.find(
      (tx) => tx.title === "Saldo Awal · Jago",
    );
    const firstExpenseTx = listAll.items.find(
      (tx) => tx.title === "Makan siang",
    );
    assert.ok(openingIncomeTx);
    assert.ok(firstExpenseTx);
    assert.equal(openingIncomeTx.amount, 1_000_000);

    const updatedFirstExpense = await updateHouseholdTransaction(
      pool,
      ownerA.householdId,
      firstExpenseTx.id,
      {
        title: "Makan siang & kopi",
        amount: 70_000,
        type: "expense",
        categoryGroup: "operasional",
        subCategory: "Makan & Minuman",
        accountId: jagoId,
        occurredAt: firstExpenseTx.occurredAt,
      },
      now,
    );
    assert.equal(updatedFirstExpense.amount, 70_000);

    const {
      rows: [jagoAfterFirstExpEdit],
    } = await pool.query(
      "SELECT balance::int, opening_balance::int FROM accounts WHERE id = $1",
      [jagoId],
    );
    assert.deepEqual(jagoAfterFirstExpEdit, {
      balance: 880_000,
      opening_balance: 0,
    });

    await updateHouseholdTransaction(
      pool,
      ownerA.householdId,
      openingIncomeTx.id,
      {
        title: openingIncomeTx.title,
        amount: 800_000,
        type: "income",
        categoryGroup: "saving",
        subCategory: "Saldo Awal",
        accountId: jagoId,
        occurredAt: openingIncomeTx.occurredAt,
      },
      now,
    );

    const {
      rows: [jagoAfterOpeningEdit],
    } = await pool.query("SELECT balance::int FROM accounts WHERE id = $1", [
      jagoId,
    ]);
    assert.equal(jagoAfterOpeningEdit.balance, 680_000);

    const listAfterEdit = await listHouseholdTransactions(
      pool,
      ownerA.householdId,
      {},
      now,
    );
    const summaryAfterEdit = await queryDashboardSummary(
      pool,
      ownerA.householdId,
      ownerA.userId,
      "month",
      now,
    );
    assert.equal(listAfterEdit.totalIncome, 1_500_000);
    assert.equal(summaryAfterEdit.totalIncome, 1_500_000);
    assert.equal(summaryAfterEdit.totalExpense, 220_000);
    assert.equal(summaryAfterEdit.netCashflow, 1_280_000);

    await deleteHouseholdTransaction(
      pool,
      ownerA.householdId,
      firstExpenseTx.id,
    );
    const {
      rows: [jagoAfterDelFirstExp],
    } = await pool.query("SELECT balance::int FROM accounts WHERE id = $1", [
      jagoId,
    ]);
    assert.equal(jagoAfterDelFirstExp.balance, 750_000);

    await updateHouseholdTransaction(
      pool,
      ownerA.householdId,
      manualExp.id,
      {
        title: "Belanja mingguan",
        amount: 100_000,
        type: "expense",
        categoryGroup: "operasional",
        subCategory: "Groceries",
        accountId: jagoId,
        occurredAt: manualExp.occurredAt,
      },
      now,
    );
    const detailManual = await readHouseholdTransaction(
      pool,
      ownerA.householdId,
      manualExp.id,
      now,
    );
    assert.equal(detailManual.amount, 100_000);
    assert.equal(detailManual.createdByName, "Owner B");
    await assert.rejects(
      readHouseholdTransaction(pool, ownerB.householdId, manualExp.id, now),
      { status: 404 },
    );
    await pool.query(
      "UPDATE transactions SET created_by_user_id=NULL WHERE id=$1",
      [manualExp.id],
    );
    assert.equal(
      (
        await readHouseholdTransaction(
          pool,
          ownerA.householdId,
          manualExp.id,
          now,
        )
      ).createdByName,
      undefined,
    );

    await deleteHouseholdTransaction(pool, ownerA.householdId, manualExp.id);
    const overview3 = await readAssetOverview(pool, ownerA.householdId);
    assert.equal(
      overview3.accounts.find((a) => a.id === jagoId)?.balance,
      900_000,
    );

    await archiveHouseholdAccount(pool, ownerA.householdId, bca.id, now);
    await assert.rejects(
      () => archiveHouseholdAccount(pool, ownerA.householdId, jagoId, now),
      (err) => err instanceof LedgerError && err.status === 400,
    );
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
