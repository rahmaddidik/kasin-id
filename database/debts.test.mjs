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

const { createHouseholdAccount, readAssetOverview } = await import(
  "../src/lib/assetsLedger.ts"
);
const {
  createHouseholdDebt,
  payHouseholdDebt,
  readHouseholdDebtOverview,
  updateHouseholdDebt,
  archiveHouseholdDebt,
} = await import("../src/lib/debtsLedger.ts");
const { readHouseholdMonthlyBudget, configureHouseholdMonthlyBudget } =
  await import("../src/lib/budgetsLedger.ts");
const { queryDashboardSummary } = await import("../src/lib/dashboardQuery.ts");
const { readHouseholdAnalyticsReport } = await import(
  "../src/lib/analyticsLedger.ts"
);
const {
  listHouseholdTransactions,
  updateHouseholdTransaction,
  deleteHouseholdTransaction,
} = await import("../src/lib/transactionsLedger.ts");

const { listNotifications, markNotificationsRead, updateNotificationSettings } =
  await import("../src/lib/notificationsLedger.ts");
const { updateHouseholdDetails } = await import(
  "../src/lib/householdSettings.ts"
);
const { resolveHouseholdPeriod } = await import(
  "../src/lib/householdPeriods.ts"
);

test("Debt payments are atomic, isolated, and realized in the selected household budget period", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgresql://rumta:rumta_local@127.0.0.1:5432/rumta",
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_debts_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString: url.href });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
  });
  let schemaCreated = false;
  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    for (const file of [
      "0001_initial_schema.sql",
      "0002_period_integrity.sql",
      "0003_account_badge_color.sql",
      "0004_debt_payment_period.sql",
      "0005_debt_categories.sql",
      "0006_monthly_budget_total_limit.sql",
      "0008_notification_center.sql",
      "0009_debt_paid_through_period.sql",
      "0010_debt_first_due_month.sql",
    ]) {
      await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
    }
    const now = new Date("2026-12-20T04:00:00Z");
    const owner = await provisionGoogleAccount(pool, {
      subject: "debt-owner",
      email: "debt-owner@example.test",
      fullname: "Owner",
    });
    const other = await provisionGoogleAccount(pool, {
      subject: "debt-other",
      email: "debt-other@example.test",
      fullname: "Other",
    });
    await pool.query("UPDATE households SET cutoff_day = 25 WHERE id = $1", [
      owner.householdId,
    ]);
    const accountPayload = {
      kind: "bank",
      name: "QA Bank",
      shortCode: "QA",
      subtitle: "",
      balance: 1_000_000,
      includeInNetWorth: true,
    };
    const account = await createHouseholdAccount(
      pool,
      owner.householdId,
      accountPayload,
      now,
      owner.userId,
    );
    const otherAccount = await createHouseholdAccount(
      pool,
      other.householdId,
      accountPayload,
      now,
      other.userId,
    );
    const debtPayload = {
      name: "Kendaraan",
      category: "vehicle",
      monthlyInstallment: 200_000,
      totalTenor: 3,
      paidTenor: 1,
      dueDay: 31,
      defaultAccountId: account.id,
      autoSyncBudget: true,
    };
    await assert.rejects(
      createHouseholdDebt(
        pool,
        owner.householdId,
        { ...debtPayload, defaultAccountId: otherAccount.id },
        now,
      ),
      { status: 404 },
    );
    const debt = await createHouseholdDebt(
      pool,
      owner.householdId,
      debtPayload,
      now,
    );
    const reminderNow = new Date("2026-12-29T04:00:00Z");
    const notificationResults = await Promise.all([
      listNotifications(
        pool,
        owner.householdId,
        owner.userId,
        "bill",
        reminderNow,
      ),
      listNotifications(
        pool,
        owner.householdId,
        owner.userId,
        "bill",
        reminderNow,
      ),
    ]);
    assert.equal(notificationResults[0].dueReminder.debtId, debt.id);
    assert.equal(notificationResults[1].items.length, 1);
    const overdue = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      new Date("2027-01-01T04:00:00Z"),
    );
    assert.equal(
      overdue.dueReminders.find((item) => item.debtId === debt.id).daysUntilDue,
      -1,
    );
    const reminderId = notificationResults[1].items[0].id;
    await assert.rejects(
      markNotificationsRead(pool, other.householdId, other.userId, reminderId),
      { status: 404 },
    );
    await markNotificationsRead(
      pool,
      owner.householdId,
      owner.userId,
      reminderId,
    );
    assert.equal(
      (
        await listNotifications(
          pool,
          owner.householdId,
          owner.userId,
          "bill",
          reminderNow,
        )
      ).items[0].unread,
      false,
    );
    await updateNotificationSettings(pool, owner.userId, {
      dueReminderH3: false,
    });
    assert.equal(
      (
        await listNotifications(
          pool,
          owner.householdId,
          owner.userId,
          "bill",
          reminderNow,
        )
      ).dueReminder,
      null,
    );
    await updateNotificationSettings(pool, owner.userId, {
      dueReminderH3: true,
    });
    assert.equal(debt.remainingPrincipal, 400_000);
    assert.equal(debt.paidTenor, 1);
    assert.deepEqual(
      (await readHouseholdDebtOverview(pool, other.householdId, now)).debts,
      [],
    );
    assert.equal(
      (await readHouseholdDebtOverview(pool, owner.householdId, now))
        .monthlyIncome,
      0,
    );
    const budget = () =>
      readHouseholdMonthlyBudget(pool, owner.householdId, now);
    const cicilan = (result) =>
      result.categories.find((category) => category.key === "cicilan");
    assert.equal(cicilan(await budget()).limit, 200_000);
    await configureHouseholdMonthlyBudget(
      pool,
      owner.householdId,
      { operasional: 100_000, cicilan: 300_000, pendidikan: 0, saving: 0 },
      now,
    );
    assert.equal(cicilan(await budget()).automaticLimit, 200_000);
    assert.equal(cicilan(await budget()).limit, 300_000);
    await assert.rejects(
      configureHouseholdMonthlyBudget(
        pool,
        owner.householdId,
        { operasional: 0, cicilan: 100_000, pendidikan: 0, saving: 0 },
        now,
      ),
      { status: 400 },
    );
    const nextCycle = debt.paymentCycles.find(
      (cycle) => cycle.value === "next_cycle",
    );
    const next = {
      accountId: account.id,
      cycleMode: "next_cycle",
      periodStart: nextCycle.periodStart,
    };
    await assert.rejects(
      payHouseholdDebt(
        pool,
        other.householdId,
        other.userId,
        debt.id,
        { ...next, accountId: otherAccount.id },
        now,
      ),
      { status: 404 },
    );
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        debt.id,
        { ...next, accountId: otherAccount.id },
        now,
      ),
      { status: 404 },
    );
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        debt.id,
        { ...next, periodStart: "2020-01-01T00:00:00.000Z" },
        now,
      ),
      { status: 409 },
    );
    const results = await Promise.allSettled([
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        debt.id,
        next,
        now,
      ),
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        debt.id,
        next,
        now,
      ),
    ]);
    assert.equal(
      results.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      results.find((result) => result.status === "rejected").reason.status,
      409,
    );
    const { transaction, debt: updated } = results.find(
      (result) => result.status === "fulfilled",
    ).value;
    assert.equal(updated.paidTenor, 2);
    assert.equal(transaction.debtId, debt.id);
    assert.equal(transaction.subCategory, "Lainnya");
    assert.equal(transaction.occurredAt, now.toISOString());
    assert.equal(
      (await readAssetOverview(pool, owner.householdId)).totalNetWorth,
      800_000,
    );
    assert.equal(cicilan(await budget()).spent, 0);
    const nextDate = new Date(nextCycle.periodStart);
    const nextBudget = await readHouseholdMonthlyBudget(
      pool,
      owner.householdId,
      nextDate,
    );
    assert.equal(cicilan(nextBudget).spent, 200_000);
    assert.equal(cicilan(nextBudget).limit, 200_000);
    const home = await queryDashboardSummary(
      pool,
      owner.householdId,
      owner.userId,
      "month",
      now,
    );
    assert.equal(home.totalExpense, 200_000);
    assert.equal(cicilan(home).spent, 0);
    const report = await readHouseholdAnalyticsReport(
      pool,
      owner.householdId,
      "month",
      0,
      now,
    );
    assert.equal(report.totalExpense, home.totalExpense);
    await assert.rejects(
      updateHouseholdTransaction(
        pool,
        owner.householdId,
        transaction.id,
        { ...transaction, amount: 100_000 },
        now,
      ),
      { status: 400 },
    );
    await assert.rejects(
      deleteHouseholdTransaction(pool, owner.householdId, transaction.id, now),
      { status: 400 },
    );
    const expensive = await createHouseholdDebt(
      pool,
      owner.householdId,
      {
        ...debtPayload,
        name: "Overdraft",
        paidTenor: 0,
        monthlyInstallment: 900_000,
        autoSyncBudget: false,
      },
      now,
    );
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        expensive.id,
        { accountId: account.id, cycleMode: "current_month" },
        now,
      ),
      { status: 400 },
    );
    assert.equal(
      (await readAssetOverview(pool, owner.householdId)).totalNetWorth,
      800_000,
    );
    assert.equal(cicilan(await budget()).automaticLimit, 200_000);
    const final = await payHouseholdDebt(
      pool,
      owner.householdId,
      owner.userId,
      debt.id,
      { accountId: account.id, cycleMode: "current_month" },
      now,
    );
    assert.equal(final.debt.paidTenor, 3);
    assert.equal(final.debt.remainingPrincipal, 0);
    assert.equal(
      (await readAssetOverview(pool, owner.householdId)).totalNetWorth,
      600_000,
    );
    assert.equal(cicilan(await budget()).spent, 200_000);
    assert.equal(
      cicilan(
        await readHouseholdMonthlyBudget(pool, owner.householdId, nextDate),
      ).spent,
      200_000,
    );
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        debt.id,
        { accountId: account.id, cycleMode: "next_cycle" },
        nextDate,
      ),
      { status: 409 },
    );
    const list = await listHouseholdTransactions(
      pool,
      owner.householdId,
      { categoryGroup: "cicilan" },
      now,
    );
    assert.equal(list.totalCount, 2);
    assert.equal(list.totalExpense, 400_000);
    assert.equal(
      (await readAssetOverview(pool, other.householdId)).totalNetWorth,
      1_000_000,
    );
    const overview = await readHouseholdDebtOverview(
      pool,
      owner.householdId,
      now,
    );
    assert.equal(overview.totalMonthlyInstallment, 900_000);
    const editedPayload = {
      ...debtPayload,
      name: "KTA Terkoreksi",
      category: "kta",
      monthlyInstallment: 100_000,
      totalTenor: 4,
      paidTenor: 1,
      dueDay: 22,
      autoSyncBudget: true,
    };
    await assert.rejects(
      updateHouseholdDebt(
        pool,
        other.householdId,
        expensive.id,
        { ...editedPayload, defaultAccountId: otherAccount.id },
        now,
      ),
      { status: 404 },
    );
    await assert.rejects(
      updateHouseholdDebt(
        pool,
        owner.householdId,
        expensive.id,
        { ...editedPayload, defaultAccountId: otherAccount.id },
        now,
      ),
      { status: 404 },
    );
    const edited = await updateHouseholdDebt(
      pool,
      owner.householdId,
      expensive.id,
      editedPayload,
      now,
    );
    assert.equal(edited.category, "kta");
    assert.equal(edited.dueDay, 22);
    assert.equal(edited.remainingPrincipal, 300_000);
    assert.equal(edited.paidTenor, 1);
    assert.equal(edited.hasPayments, false);
    assert.equal(cicilan(await budget()).automaticLimit, 300_000);
    const payment = await payHouseholdDebt(
      pool,
      owner.householdId,
      owner.userId,
      edited.id,
      { accountId: account.id, cycleMode: "current_month" },
      now,
    );
    assert.equal(payment.transaction.subCategory, "KTA");
    assert.equal(payment.debt.hasPayments, true);
    await assert.rejects(
      updateHouseholdDebt(
        pool,
        owner.householdId,
        edited.id,
        editedPayload,
        now,
      ),
      { status: 409 },
    );
    const afterEdit = await updateHouseholdDebt(
      pool,
      owner.householdId,
      edited.id,
      {
        ...editedPayload,
        paidTenor: 2,
        dueDay: 5,
        category: "bank",
        monthlyInstallment: 150_000,
      },
      now,
    );
    assert.equal(afterEdit.remainingPrincipal, 300_000);
    assert.equal(afterEdit.category, "bank");
    assert.equal(afterEdit.dueDay, 5);
    await assert.rejects(
      archiveHouseholdDebt(pool, other.householdId, edited.id),
      { status: 404 },
    );
    await archiveHouseholdDebt(pool, owner.householdId, edited.id);
    await archiveHouseholdDebt(pool, owner.householdId, edited.id);
    assert.equal(
      (
        await readHouseholdDebtOverview(pool, owner.householdId, now)
      ).debts.some((item) => item.id === edited.id),
      false,
    );
    assert.equal(
      (await readAssetOverview(pool, owner.householdId)).totalNetWorth,
      500_000,
    );
    const historical = await listHouseholdTransactions(
      pool,
      owner.householdId,
      { categoryGroup: "cicilan" },
      now,
    );
    assert.equal(
      historical.items.find((item) => item.id === payment.transaction.id)
        .subCategory,
      "KTA",
    );
    assert.equal(historical.totalExpense, 500_000);
    assert.equal(cicilan(await budget()).spent, 300_000);
    assert.equal(cicilan(await budget()).automaticLimit, 300_000);
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        edited.id,
        { accountId: account.id, cycleMode: "next_cycle" },
        now,
      ),
      { status: 404 },
    );
    const oldPeriod = await resolveHouseholdPeriod(
      pool,
      owner.householdId,
      now,
    );
    const changed = await updateHouseholdDetails(
      pool,
      owner.householdId,
      owner.userId,
      { householdName: "Buku Kas Baru", cutoffDay: 10 },
      now,
    );
    assert.equal(changed.householdName, "Buku Kas Baru");
    assert.equal(changed.cutoffDay, 10);
    const keptPeriod = await resolveHouseholdPeriod(
      pool,
      owner.householdId,
      now,
    );
    assert.equal(keptPeriod.startsAt.getTime(), oldPeriod.startsAt.getTime());
    assert.equal(keptPeriod.endsAt.getTime(), oldPeriod.endsAt.getTime());
    await assert.rejects(
      updateHouseholdDetails(
        pool,
        owner.householdId,
        other.userId,
        { cutoffDay: 1 },
        now,
      ),
      { status: 403 },
    );

    const prePaidNow = new Date("2026-12-20T04:00:00Z");
    const prePaidDebt = await createHouseholdDebt(
      pool,
      owner.householdId,
      {
        name: "Flexi Pre-Paid",
        category: "kta",
        monthlyInstallment: 100_000,
        totalTenor: 6,
        paidTenor: 2,
        dueDay: 6,
        defaultAccountId: account.id,
        autoSyncBudget: false,
        currentPeriodPaid: true,
      },
      prePaidNow,
    );
    assert.equal(prePaidDebt.paymentCycles[0].paid, true);
    assert.equal(prePaidDebt.currentPeriodPaid, true);
    assert.equal(prePaidDebt.currentPeriodPaidByPayment, false);
    const prePaidNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      prePaidNotif.dueReminders.some((item) => item.debtId === prePaidDebt.id),
      false,
    );
    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        prePaidDebt.id,
        { accountId: account.id, cycleMode: "current_month" },
        prePaidNow,
      ),
      { status: 409 },
    );
    const prePaidNext = await payHouseholdDebt(
      pool,
      owner.householdId,
      owner.userId,
      prePaidDebt.id,
      { accountId: account.id, cycleMode: "next_cycle" },
      prePaidNow,
    );
    assert.equal(prePaidNext.debt.paidTenor, 3);
    const thirdPeriodNow = new Date("2027-02-05T04:00:00Z");
    const thirdPeriodNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      thirdPeriodNow,
    );
    assert.equal(
      thirdPeriodNotif.dueReminders.some(
        (item) => item.debtId === prePaidDebt.id,
      ),
      true,
    );

    const toggleDebt = await createHouseholdDebt(
      pool,
      owner.householdId,
      {
        name: "KTA Toggle",
        category: "kta",
        monthlyInstallment: 50_000,
        totalTenor: 4,
        paidTenor: 0,
        dueDay: 6,
        defaultAccountId: account.id,
        autoSyncBudget: false,
      },
      prePaidNow,
    );
    const beforeToggleNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      beforeToggleNotif.dueReminders.some(
        (item) => item.debtId === toggleDebt.id,
      ),
      true,
    );
    const toggledOn = await updateHouseholdDebt(
      pool,
      owner.householdId,
      toggleDebt.id,
      {
        name: "KTA Toggle",
        category: "kta",
        monthlyInstallment: 50_000,
        totalTenor: 4,
        paidTenor: 0,
        dueDay: 6,
        defaultAccountId: account.id,
        autoSyncBudget: false,
        currentPeriodPaid: true,
      },
      prePaidNow,
    );
    assert.equal(toggledOn.currentPeriodPaid, true);
    const afterToggleOnNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      afterToggleOnNotif.dueReminders.some(
        (item) => item.debtId === toggleDebt.id,
      ),
      false,
    );
    assert.equal(
      afterToggleOnNotif.items.some((item) => item.title === "KTA Toggle"),
      false,
    );
    const toggledOff = await updateHouseholdDebt(
      pool,
      owner.householdId,
      toggleDebt.id,
      {
        name: "KTA Toggle",
        category: "kta",
        monthlyInstallment: 50_000,
        totalTenor: 4,
        paidTenor: 0,
        dueDay: 6,
        defaultAccountId: account.id,
        autoSyncBudget: false,
        currentPeriodPaid: false,
      },
      prePaidNow,
    );
    assert.equal(toggledOff.currentPeriodPaid, false);
    assert.equal(toggledOff.paymentCycles[0].paid, false);

    const janStartDebt = await createHouseholdDebt(
      pool,
      owner.householdId,
      {
        name: "KTA Januari",
        category: "kta",
        monthlyInstallment: 120_000,
        totalTenor: 1,
        paidTenor: 0,
        dueDay: 6,
        firstDueMonth: "2027-01",
        defaultAccountId: account.id,
        autoSyncBudget: true,
      },
      prePaidNow,
    );
    assert.equal(janStartDebt.paymentCycles.length, 1);
    assert.equal(janStartDebt.paymentCycles[0].value, "next_cycle");
    assert.equal(janStartDebt.paymentCycles[0].dueDate, "2027-01-06");
    assert.equal(janStartDebt.paymentCycles[0].paid, false);
    assert.equal(janStartDebt.dueLabel, "6 Jan");
    assert.equal(janStartDebt.currentPeriodBeforeStart, true);

    const decBeforeStartNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      decBeforeStartNotif.dueReminders.some(
        (item) => item.debtId === janStartDebt.id,
      ),
      false,
    );

    const decBudgetWithFutureDebt = await readHouseholdMonthlyBudget(
      pool,
      owner.householdId,
      prePaidNow,
    );
    assert.equal(cicilan(decBudgetWithFutureDebt).automaticLimit, 300_000);

    const janBudgetWithFutureDebt = await readHouseholdMonthlyBudget(
      pool,
      owner.householdId,
      new Date("2027-01-01T04:00:00Z"),
    );
    assert.equal(cicilan(janBudgetWithFutureDebt).automaticLimit, 320_000);

    await assert.rejects(
      payHouseholdDebt(
        pool,
        owner.householdId,
        owner.userId,
        janStartDebt.id,
        { accountId: account.id, cycleMode: "current_month" },
        prePaidNow,
      ),
      { status: 409 },
    );

    const janDueNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      new Date("2027-01-03T04:00:00Z"),
    );
    assert.equal(
      janDueNotif.dueReminders.some((item) => item.debtId === janStartDebt.id),
      true,
    );

    const paidJanStart = await payHouseholdDebt(
      pool,
      owner.householdId,
      owner.userId,
      janStartDebt.id,
      { accountId: account.id, cycleMode: "next_cycle" },
      prePaidNow,
    );
    assert.equal(paidJanStart.debt.paidTenor, 1);

    const moveStartDebt = await createHouseholdDebt(
      pool,
      owner.householdId,
      {
        name: "KTA Pindah Bulan",
        category: "kta",
        monthlyInstallment: 40_000,
        totalTenor: 2,
        paidTenor: 0,
        dueDay: 6,
        defaultAccountId: account.id,
        autoSyncBudget: false,
      },
      prePaidNow,
    );
    const beforeMoveNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      beforeMoveNotif.dueReminders.some(
        (item) => item.debtId === moveStartDebt.id,
      ),
      true,
    );
    await updateHouseholdDebt(
      pool,
      owner.householdId,
      moveStartDebt.id,
      {
        name: "KTA Pindah Bulan",
        category: "kta",
        monthlyInstallment: 40_000,
        totalTenor: 2,
        paidTenor: 0,
        dueDay: 6,
        firstDueMonth: "2027-01",
        defaultAccountId: account.id,
        autoSyncBudget: false,
      },
      prePaidNow,
    );
    const afterMoveNotif = await listNotifications(
      pool,
      owner.householdId,
      owner.userId,
      { view: "recent" },
      prePaidNow,
    );
    assert.equal(
      afterMoveNotif.dueReminders.some(
        (item) => item.debtId === moveStartDebt.id,
      ),
      false,
    );
    assert.equal(
      afterMoveNotif.items.some((item) => item.title === "KTA Pindah Bulan"),
      false,
    );
  } finally {
    await pool.end();
    if (schemaCreated) await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
