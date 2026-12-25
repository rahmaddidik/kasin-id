import assert from "node:assert/strict";
import { transferHouseholdAssets } from "../src/lib/assetsLedger.ts";
import {
  configureHouseholdMonthlyBudget,
  readHouseholdMonthlyBudget,
} from "../src/lib/budgetsLedger.ts";
import { queryDashboardSummary } from "../src/lib/dashboardQuery.ts";
import { LedgerError } from "../src/lib/ledgerErrors.ts";
import {
  createHouseholdPlanner,
  depositHouseholdPlanner,
  readHouseholdPlannerOverview,
  spendHouseholdPlanner,
} from "../src/lib/plannersLedger.ts";
import {
  deleteHouseholdTransaction,
  updateHouseholdTransaction,
} from "../src/lib/transactionsLedger.ts";
import { listHouseholdTransactions } from "../src/lib/transactionsQuery.ts";
import { setupMultiAccountPlannerFixture } from "./budgetTestHelpers.mjs";

export async function verifyMultiAccountPlannerUse(pool) {
  const now = new Date("2026-12-20T05:00:00Z");
  const { owner, bca, bibit, mandiriDidik } =
    await setupMultiAccountPlannerFixture(pool, "ba-use", now);

  await configureHouseholdMonthlyBudget(
    pool,
    owner.householdId,
    {
      totalLimit: 15_000_000,
      operasional: 6_000_000,
      cicilan: 3_000_000,
      pendidikan: 3_000_000,
      saving: 3_000_000,
    },
    now,
  );

  const planner = await createHouseholdPlanner(
    pool,
    owner.householdId,
    {
      name: "Liburan Akhir Tahun",
      description: "Tiket dan akomodasi",
      iconKey: "plane",
      targetAmount: 10_000_000,
      monthsRemaining: 6,
      targetMonthLabel: "Jun 2027",
    },
    now,
  );
  await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    { amount: 5_000_000, sourceAccountId: bca.id, targetAccountId: bibit.id },
    now,
  );
  await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    {
      amount: 5_000_000,
      sourceAccountId: bca.id,
      targetAccountId: mandiriDidik.id,
    },
    now,
  );

  const overviewBefore = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const plannerBefore = overviewBefore.planners.find(
    (item) => item.id === planner.id,
  );
  assert.ok(plannerBefore);
  assert.equal(plannerBefore.currentAmount, 10_000_000);
  assert.deepEqual(plannerBefore.accountAllocations, [
    { accountId: bibit.id, accountName: "Bibit", amount: 5_000_000 },
    {
      accountId: mandiriDidik.id,
      accountName: "Mandiri Didik",
      amount: 5_000_000,
    },
  ]);

  const budgetBefore = await readHouseholdMonthlyBudget(
    pool,
    owner.householdId,
    now,
  );
  const homeBefore = await queryDashboardSummary(
    pool,
    owner.householdId,
    owner.userId,
    "month",
    now,
  );

  const usedFirst = await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    {
      amount: 4_000_000,
      accountId: bibit.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T10:00:00+07:00",
      note: "Tiket pesawat",
    },
    now,
  );
  assert.equal(usedFirst.planner.currentAmount, 6_000_000);
  assert.equal(usedFirst.transaction.type, "expense");
  assert.equal(usedFirst.transaction.plannerId, planner.id);

  const overviewMid = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const plannerMid = overviewMid.planners.find(
    (item) => item.id === planner.id,
  );
  assert.ok(plannerMid);
  assert.deepEqual(plannerMid.accountAllocations, [
    {
      accountId: mandiriDidik.id,
      accountName: "Mandiri Didik",
      amount: 5_000_000,
    },
    { accountId: bibit.id, accountName: "Bibit", amount: 1_000_000 },
  ]);

  const txList = await listHouseholdTransactions(
    pool,
    owner.householdId,
    {},
    now,
  );
  const usedTx = txList.items.find(
    (item) => item.id === usedFirst.transaction.id,
  );
  assert.ok(usedTx);
  assert.equal(usedTx.type, "expense");
  assert.equal(usedTx.plannerId, planner.id);

  const budgetAfterUse = await readHouseholdMonthlyBudget(
    pool,
    owner.householdId,
    now,
  );
  assert.equal(budgetAfterUse.totalRealized, budgetBefore.totalRealized);
  assert.equal(budgetAfterUse.safeDailyLimit, budgetBefore.safeDailyLimit);

  const homeAfterUse = await queryDashboardSummary(
    pool,
    owner.householdId,
    owner.userId,
    "month",
    now,
  );
  assert.equal(homeAfterUse.totalExpense, homeBefore.totalExpense + 4_000_000);

  for (const invalidSpend of [
    { amount: 7_000_000, accountId: mandiriDidik.id },
    { amount: 2_000_000, accountId: bibit.id },
  ]) {
    await assert.rejects(
      () =>
        spendHouseholdPlanner(
          pool,
          owner.householdId,
          owner.userId,
          planner.id,
          {
            ...invalidSpend,
            categoryGroup: "operasional",
            subCategory: "Lainnya",
            occurredAt: "2026-12-20T11:00:00+07:00",
          },
          now,
        ),
      (err) => err instanceof LedgerError && err.status === 400,
    );
  }

  await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    {
      amount: 1_000_000,
      accountId: bibit.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T11:10:00+07:00",
    },
    now,
  );
  await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    planner.id,
    {
      amount: 5_000_000,
      accountId: mandiriDidik.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T11:15:00+07:00",
      archiveAfterUse: true,
    },
    now,
  );
  const overviewFinal = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  assert.equal(
    overviewFinal.planners.some((item) => item.id === planner.id),
    false,
  );
}

export async function verifyPlannerTxGuardsAndAllocations(pool) {
  const now = new Date("2026-12-20T05:00:00Z");
  const { owner, bca, bibit, mandiriDidik } =
    await setupMultiAccountPlannerFixture(pool, "ba-reconcile", now);

  const multiPlanner = await createHouseholdPlanner(
    pool,
    owner.householdId,
    {
      name: "Dana Liburan",
      description: "Multi rekening",
      iconKey: "plane",
      targetAmount: 10_000_000,
      monthsRemaining: 6,
      targetMonthLabel: "Jun 2027",
    },
    now,
  );
  const dep1 = await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    multiPlanner.id,
    { amount: 5_000_000, sourceAccountId: bca.id, targetAccountId: bibit.id },
    now,
  );
  await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    multiPlanner.id,
    {
      amount: 5_000_000,
      sourceAccountId: bca.id,
      targetAccountId: mandiriDidik.id,
    },
    now,
  );

  await assert.rejects(
    () =>
      updateHouseholdTransaction(
        pool,
        owner.householdId,
        dep1.transaction.id,
        {
          title: "Ubah Setor",
          amount: 1_000_000,
          type: "transfer",
          categoryGroup: "saving",
          subCategory: "Target Planner",
          accountId: bca.id,
          occurredAt: dep1.transaction.occurredAt,
        },
        now,
      ),
    (err) => err instanceof LedgerError && err.status === 400,
  );
  await assert.rejects(
    () =>
      deleteHouseholdTransaction(pool, owner.householdId, dep1.transaction.id),
    (err) => err instanceof LedgerError && err.status === 400,
  );

  const spentFromThirdAccount = await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    multiPlanner.id,
    {
      amount: 2_000_000,
      accountId: bca.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T10:00:00+07:00",
      note: "DP Hotel",
    },
    now,
  );
  await assert.rejects(
    () =>
      updateHouseholdTransaction(
        pool,
        owner.householdId,
        spentFromThirdAccount.transaction.id,
        {
          title: "Ubah Pakai",
          amount: 500_000,
          type: "expense",
          categoryGroup: "operasional",
          subCategory: "Lainnya",
          accountId: bca.id,
          occurredAt: spentFromThirdAccount.transaction.occurredAt,
        },
        now,
      ),
    (err) => err instanceof LedgerError && err.status === 400,
  );
  await assert.rejects(
    () =>
      deleteHouseholdTransaction(
        pool,
        owner.householdId,
        spentFromThirdAccount.transaction.id,
      ),
    (err) => err instanceof LedgerError && err.status === 400,
  );

  const overviewAmbiguous = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const ambiguousItem = overviewAmbiguous.planners.find(
    (item) => item.id === multiPlanner.id,
  );
  assert.ok(ambiguousItem);
  assert.equal(ambiguousItem.currentAmount, 8_000_000);
  assert.equal(ambiguousItem.accountAllocations, undefined);

  await transferHouseholdAssets(
    pool,
    owner.householdId,
    owner.userId,
    {
      fromAccountId: bibit.id,
      toAccountId: bca.id,
      amount: 5_000_000,
      occurredAt: "2026-12-20T11:00:00+07:00",
    },
    now,
  );
  await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    multiPlanner.id,
    {
      amount: 4_000_000,
      accountId: bca.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T11:30:00+07:00",
    },
    now,
  );
  const overviewAfterTransfer = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const afterTransferItem = overviewAfterTransfer.planners.find(
    (item) => item.id === multiPlanner.id,
  );
  assert.ok(afterTransferItem);
  assert.equal(afterTransferItem.currentAmount, 4_000_000);
  assert.deepEqual(afterTransferItem.accountAllocations, [
    {
      accountId: mandiriDidik.id,
      accountName: "Mandiri Didik",
      amount: 4_000_000,
    },
  ]);

  await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    multiPlanner.id,
    {
      amount: 4_000_000,
      accountId: bca.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T12:00:00+07:00",
      archiveAfterUse: false,
    },
    now,
  );
  const overviewZero = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const zeroItem = overviewZero.planners.find(
    (item) => item.id === multiPlanner.id,
  );
  assert.ok(zeroItem);
  assert.equal(zeroItem.currentAmount, 0);
  assert.equal(zeroItem.accountAllocations, undefined);

  const singlePlanner = await createHouseholdPlanner(
    pool,
    owner.householdId,
    {
      name: "Dana Single",
      description: "Satu rekening",
      iconKey: "tent",
      targetAmount: 5_000_000,
      monthsRemaining: 3,
      targetMonthLabel: "Mar 2027",
    },
    now,
  );
  await depositHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    singlePlanner.id,
    { amount: 3_000_000, sourceAccountId: bca.id, targetAccountId: bibit.id },
    now,
  );
  await assert.rejects(
    () =>
      spendHouseholdPlanner(
        pool,
        owner.householdId,
        owner.userId,
        singlePlanner.id,
        {
          amount: 3_000_000,
          accountId: bibit.id,
          categoryGroup: "operasional",
          subCategory: "Lainnya",
          occurredAt: "2026-12-20T12:01:00+07:00",
          archiveAfterUse: true,
        },
        now,
      ),
    (err) => err instanceof LedgerError && err.status === 400,
  );
  await spendHouseholdPlanner(
    pool,
    owner.householdId,
    owner.userId,
    singlePlanner.id,
    {
      amount: 1_000_000,
      accountId: bca.id,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: "2026-12-20T11:45:00+07:00",
    },
    now,
  );
  const overviewSingle = await readHouseholdPlannerOverview(
    pool,
    owner.householdId,
    now,
  );
  const singleItem = overviewSingle.planners.find(
    (item) => item.id === singlePlanner.id,
  );
  assert.ok(singleItem);
  assert.equal(singleItem.currentAmount, 2_000_000);
  assert.deepEqual(singleItem.accountAllocations, [
    { accountId: bibit.id, accountName: "Bibit", amount: 2_000_000 },
  ]);
}
