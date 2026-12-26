import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { Pool } from "pg";

const repoRoot = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(repoRoot, "src", specifier.slice(2));
      const tsPath = `${target}.ts`;
      const indexTsPath = path.join(target, "index.ts");
      if (existsSync(tsPath)) {
        return nextResolve(pathToFileURL(tsPath).href, context);
      }
      if (existsSync(indexTsPath)) {
        return nextResolve(pathToFileURL(indexTsPath).href, context);
      }
    }
    if (
      specifier.startsWith("./") &&
      !specifier.endsWith(".ts") &&
      !specifier.endsWith(".mjs") &&
      !specifier.endsWith(".js") &&
      context.parentURL?.endsWith(".ts")
    ) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname);
      const tsPath = path.join(parentDir, `${specifier}.ts`);
      if (existsSync(tsPath)) {
        return nextResolve(pathToFileURL(tsPath).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const {
  openChat,
  readChatRoom,
  deleteChatMessage,
  deletePrivateChat,
  completeChatAiRun,
} = await import("../src/lib/chatLedger.ts");

const { prepareChatTurn } = await import("../src/lib/chatQuota.ts");
const { generateChatAiReply } = await import("../src/lib/chatAi.ts");
const {
  buildCreateTransactionDraftProposal,
  buildUpdateTransactionDraftProposal,
  buildDeleteTransactionDraftProposal,
} = await import("../src/lib/chatActionPreview.ts");
const {
  confirmChatAction,
  reviseChatAction,
  cancelChatAction,
  readChatActionById,
} = await import("../src/lib/chatActions.ts");
const { createHouseholdManualTransaction, updateHouseholdTransaction } =
  await import("../src/lib/transactionsLedger.ts");
const { createHouseholdDebt, payHouseholdDebt } = await import(
  "../src/lib/debtsLedger.ts"
);
const { createHouseholdPlanner, depositHouseholdPlanner } = await import(
  "../src/lib/plannersLedger.ts"
);

async function setupIsolatedDb(t) {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_chatact_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({
    connectionString: url.href,
    connectionTimeoutMillis: 5000,
  });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
    connectionTimeoutMillis: 5000,
  });
  t.after(async () => {
    await pool.end();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.end();
  });
  await admin.query(`CREATE SCHEMA ${schema}`);
  for (const file of (await readdir("database/migrations"))
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
  }
  return pool;
}

async function seedHousehold(pool) {
  const householdId = randomUUID();
  const owner = { householdId, userId: randomUUID(), role: "owner" };
  const member = { householdId, userId: randomUUID(), role: "member" };
  const bcaId = randomUUID();
  const tunaiId = randomUUID();

  await pool.query(
    "INSERT INTO households(id, name, timezone, cutoff_day) VALUES ($1, 'Keluarga Uji', 'Asia/Jakarta', 25)",
    [householdId],
  );
  for (const [idx, actor] of [owner, member].entries()) {
    await pool.query(
      "INSERT INTO users(id, google_subject, email, fullname) VALUES ($1, $2, $3, $4)",
      [
        actor.userId,
        actor.userId,
        `${actor.userId}@example.test`,
        idx === 0 ? "Rina" : "Dimas",
      ],
    );
    await pool.query(
      "INSERT INTO household_members(id, household_id, user_id, role) VALUES ($1, $2, $3, $4)",
      [randomUUID(), householdId, actor.userId, actor.role],
    );
  }
  await pool.query(
    `INSERT INTO accounts (id, household_id, kind, name, short_code, reported_opening_balance, opening_balance, balance)
     VALUES
       ($1, $3, 'bank', 'BCA Utama', 'BCA', 1000000, 1000000, 1000000),
       ($2, $3, 'cash', 'Tunai', 'TN', 500000, 500000, 500000)`,
    [bcaId, tunaiId, householdId],
  );
  return { householdId, owner, member, bcaId, tunaiId };
}

test("Chat actions enforce single pending draft, privacy, idempotency, sync revision, and Family Room shared result", async (t) => {
  const pool = await setupIsolatedDb(t);
  const { householdId, owner, member, bcaId, tunaiId } =
    await seedHousehold(pool);
  const familyId = await openChat(pool, owner, { kind: "family" });
  const now = new Date("2026-12-24T10:00:00+07:00");

  const promptId1 = randomUUID();
  const turn1 = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: promptId1, body: "@AI catat makan siang 45rb", askAi: true },
    { aiAvailable: true, now },
  );
  assert.equal(turn1.mode, "ai");

  const aiReply1 = await generateChatAiReply({
    contextMessages: turn1.contextMessages,
    householdName: turn1.household.name,
    roomKind: turn1.roomKind,
    role: owner.role,
    timezone: turn1.household.timezone,
    cutoffDay: turn1.household.cutoffDay,
    toolContext: { pool, member: owner, now },
    streamProvider: async function* ({ tools }) {
      if (tools) {
        yield {
          functionCalls: [
            {
              name: "prepare_create_transaction_draft",
              args: {
                type: "expense",
                amount: 45000,
                categoryGroup: "operasional",
                subCategory: "Makan & Minuman",
                accountName: "BCA Utama",
                note: "Makan siang",
              },
            },
          ],
        };
      } else {
        yield { text: "Silakan tinjau draf pengeluaran ini." };
      }
    },
  });

  assert.ok(aiReply1.draftProposal);
  const completed1 = await completeChatAiRun(pool, owner, {
    runId: turn1.runId,
    conversationId: familyId,
    sourceMessageId: promptId1,
    body: aiReply1.text,
    contextMinSequence: turn1.contextMinSequence,
    stopped: false,
    draftProposal: aiReply1.draftProposal,
  });
  assert.equal(completed1.finalStatus, "completed");
  assert.ok(completed1.savedAction);
  assert.equal(completed1.savedAction.version, 1);
  assert.equal(completed1.savedAction.status, "pending");

  const memberRoom = await readChatRoom(pool, member, familyId, { limit: 50 });
  assert.equal(memberRoom.actions.length, 0);
  await assert.rejects(
    () => readChatActionById(pool, member, completed1.savedAction.id),
    (err) => err.status === 404,
  );
  await assert.rejects(
    () =>
      confirmChatAction(
        pool,
        member,
        completed1.savedAction.id,
        completed1.savedAction.version,
        now,
      ),
    (err) => err.status === 404,
  );

  const memberPromptId = randomUUID();
  const memberTurn = await prepareChatTurn(
    pool,
    member,
    familyId,
    {
      id: memberPromptId,
      body: "@AI catat kopi 20rb pakai Tunai",
      askAi: true,
    },
    { aiAvailable: true, now },
  );
  const memberClient = await pool.connect();
  const memberProposal = await buildCreateTransactionDraftProposal(
    memberClient,
    householdId,
    {
      type: "expense",
      amount: 20000,
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: tunaiId,
      note: "Kopi",
    },
    now,
  );
  memberClient.release();
  const memberCompleted = await completeChatAiRun(pool, member, {
    runId: memberTurn.runId,
    conversationId: familyId,
    sourceMessageId: memberPromptId,
    body: "Draf kopi siap.",
    contextMinSequence: memberTurn.contextMinSequence,
    stopped: false,
    draftProposal: memberProposal,
  });
  assert.equal(memberCompleted.savedAction.status, "pending");

  const revised = await reviseChatAction(
    pool,
    owner,
    completed1.savedAction.id,
    1,
    {
      type: "expense",
      amount: 48000,
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: bcaId,
      occurredAt: now.toISOString(),
      note: "Makan siang",
    },
    now,
  );
  assert.equal(revised.version, 2);

  await assert.rejects(
    () => confirmChatAction(pool, owner, completed1.savedAction.id, 1, now),
    (err) => err.status === 409,
  );

  const {
    rows: [syncBefore],
  } = await pool.query(
    "SELECT COALESCE(revision, 0)::int AS rev FROM household_sync_revisions WHERE household_id = $1",
    [householdId],
  );
  const initialRev = syncBefore?.rev ?? 0;

  const [c1, c2] = await Promise.allSettled([
    confirmChatAction(pool, owner, revised.id, 2, now),
    confirmChatAction(pool, owner, revised.id, 2, now),
  ]);
  assert.equal(c1.status, "fulfilled");
  assert.equal(c2.status, "fulfilled");
  assert.equal(c1.value.status, "confirmed");
  assert.equal(c2.value.status, "confirmed");
  assert.ok(c1.value.idempotent !== c2.value.idempotent);

  const retryConfirm = await confirmChatAction(pool, owner, revised.id, 2, now);
  assert.equal(retryConfirm.status, "confirmed");
  assert.equal(retryConfirm.idempotent, true);

  const { rows: txRows } = await pool.query(
    "SELECT id, amount::text FROM transactions WHERE household_id = $1 AND account_id = $2",
    [householdId, bcaId],
  );
  assert.equal(txRows.length, 1);
  assert.equal(Number(txRows[0].amount), 48000);

  const {
    rows: [bcaRow],
  } = await pool.query("SELECT balance::text FROM accounts WHERE id = $1", [
    bcaId,
  ]);
  assert.equal(Number(bcaRow.balance), 952000);

  const {
    rows: [syncAfter],
  } = await pool.query(
    "SELECT revision::int AS rev FROM household_sync_revisions WHERE household_id = $1",
    [householdId],
  );
  assert.ok(syncAfter.rev > initialRev);

  const memberAfter = await readChatRoom(pool, member, familyId, { limit: 50 });
  assert.ok(
    memberAfter.messages.some(
      (m) => m.metadata?.actionResult?.actionId === revised.id,
    ),
  );
});

test("Chat actions handle account clarification, duplicate detection, domain guards, expiry/staleness, and privacy mask", async (t) => {
  const pool = await setupIsolatedDb(t);
  const { householdId, owner, member, bcaId, tunaiId } =
    await seedHousehold(pool);
  const now = new Date("2026-12-24T10:00:00+07:00");

  await pool.query(
    `INSERT INTO accounts (id, household_id, kind, name, short_code, reported_opening_balance, opening_balance, balance)
     VALUES ($1, $2, 'bank', 'BCA Tabungan', 'BC2', 200000, 200000, 200000)`,
    [randomUUID(), householdId],
  );

  const client = await pool.connect();
  try {
    const missingAcc = await buildCreateTransactionDraftProposal(
      client,
      householdId,
      { type: "expense", amount: 50000, note: "Bensin" },
      now,
    );
    assert.equal(missingAcc.needsClarification, true);
    assert.equal(missingAcc.reason, "missing_account");
    assert.ok(missingAcc.quickReplies.length >= 2);

    const ambigAcc = await buildCreateTransactionDraftProposal(
      client,
      householdId,
      { type: "expense", amount: 50000, accountName: "BCA", note: "Bensin" },
      now,
    );
    assert.equal(ambigAcc.needsClarification, true);
    assert.equal(ambigAcc.reason, "ambiguous_account");
    assert.equal(ambigAcc.quickReplies.length, 2);

    await assert.rejects(
      () =>
        buildCreateTransactionDraftProposal(
          client,
          householdId,
          { type: "expense", amount: 900000, accountId: tunaiId },
          now,
        ),
      (err) => err.status === 400,
    );
  } finally {
    client.release();
  }

  const existingTx = await createHouseholdManualTransaction(
    pool,
    householdId,
    owner.userId,
    {
      type: "expense",
      amount: 48000,
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: bcaId,
      occurredAt: now.toISOString(),
      note: "Makan siang",
    },
    now,
  );

  const dupClient = await pool.connect();
  const dupProposal = await buildCreateTransactionDraftProposal(
    dupClient,
    householdId,
    {
      type: "expense",
      amount: 48000,
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: bcaId,
      note: "Makan siang lagi",
    },
    now,
  );
  dupClient.release();
  assert.equal(dupProposal.needsClarification, undefined);
  assert.equal(dupProposal.preview.duplicateCandidates.length, 1);

  const privId = randomUUID();
  const p1 = randomUUID();
  const t1 = await prepareChatTurn(
    pool,
    owner,
    privId,
    { id: p1, body: "Catat makan 48rb BCA", createPrivate: true },
    { aiAvailable: true, now },
  );
  const comp1 = await completeChatAiRun(pool, owner, {
    runId: t1.runId,
    conversationId: privId,
    sourceMessageId: p1,
    body: "Tinjau draf.",
    contextMinSequence: t1.contextMinSequence,
    stopped: false,
    draftProposal: dupProposal,
  });

  await pool.query("UPDATE chat_actions SET expires_at = $2 WHERE id = $1", [
    comp1.savedAction.id,
    new Date(now.getTime() + 5 * 60_000),
  ]);

  const expiredOutcome = await confirmChatAction(
    pool,
    owner,
    comp1.savedAction.id,
    1,
    new Date(now.getTime() + 11 * 60_000),
  );
  assert.equal(expiredOutcome.status, "refreshed");
  assert.equal(expiredOutcome.reason, "expired");
  assert.equal(expiredOutcome.action.version, 2);

  await createHouseholdManualTransaction(
    pool,
    householdId,
    member.userId,
    {
      type: "expense",
      amount: 920000,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      accountId: bcaId,
      occurredAt: now.toISOString(),
    },
    now,
  );
  const invalidOutcome = await confirmChatAction(
    pool,
    owner,
    comp1.savedAction.id,
    2,
    new Date(now.getTime() + 12 * 60_000),
  );
  assert.equal(invalidOutcome.status, "invalid");
  assert.equal(invalidOutcome.action.status, "expired");

  await pool.query("UPDATE users SET privacy_masked = true WHERE id = $1", [
    owner.userId,
  ]);
  const maskedRoom = await readChatRoom(pool, owner, privId, { limit: 50 });
  assert.equal(maskedRoom.actions.length, 0);
  await pool.query("UPDATE users SET privacy_masked = false WHERE id = $1", [
    owner.userId,
  ]);

  const debt = await createHouseholdDebt(
    pool,
    householdId,
    {
      name: "KPR",
      category: "bank",
      monthlyInstallment: 100000,
      totalTenor: 12,
      paidTenor: 0,
      dueDay: 10,
      firstDueMonth: "2026-12",
      defaultAccountId: tunaiId,
      autoSyncBudget: false,
    },
    now,
  );
  const debtPay = await payHouseholdDebt(
    pool,
    householdId,
    owner.userId,
    debt.id,
    {
      accountId: tunaiId,
      amount: 100000,
      cycleMode: "current_month",
      periodStartsAt: "2026-11-25T00:00:00+07:00",
    },
    now,
  );
  const planner = await createHouseholdPlanner(
    pool,
    householdId,
    {
      name: "Liburan",
      description: "Liburan keluarga",
      iconKey: "plane",
      targetAmount: 1000000,
      monthsRemaining: 12,
    },
    now,
  );
  const plannerDep = await depositHouseholdPlanner(
    pool,
    householdId,
    owner.userId,
    planner.id,
    { sourceAccountId: tunaiId, targetAccountId: bcaId, amount: 50000 },
    now,
  );

  const guardClient = await pool.connect();
  try {
    await assert.rejects(
      () =>
        buildUpdateTransactionDraftProposal(
          guardClient,
          householdId,
          { transactionId: debtPay.transaction.id, amount: 120000 },
          now,
        ),
      (err) => err.status === 400,
    );
    await assert.rejects(
      () =>
        buildDeleteTransactionDraftProposal(
          guardClient,
          householdId,
          plannerDep.transaction.id,
        ),
      (err) => err.status === 400,
    );

    const updProposal = await buildUpdateTransactionDraftProposal(
      guardClient,
      householdId,
      { transactionId: existingTx.id, amount: 55000, title: "Makan sore" },
      now,
    );
    assert.equal(updProposal.actionType, "transaction.update");
    assert.ok(updProposal.preview.changes.length >= 2);
  } finally {
    guardClient.release();
  }

  await updateHouseholdTransaction(
    pool,
    householdId,
    existingTx.id,
    {
      title: "Edited elsewhere",
      amount: 49000,
      type: "expense",
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: bcaId,
      occurredAt: now.toISOString(),
    },
    now,
  );

  const p2 = randomUUID();
  const t2 = await prepareChatTurn(
    pool,
    owner,
    privId,
    { id: p2, body: "Hapus transaksi makan" },
    { aiAvailable: true, now },
  );
  const delClient = await pool.connect();
  const delProposal = await buildDeleteTransactionDraftProposal(
    delClient,
    householdId,
    existingTx.id,
  );
  delClient.release();
  const comp2 = await completeChatAiRun(pool, owner, {
    runId: t2.runId,
    conversationId: privId,
    sourceMessageId: p2,
    body: "Tinjau hapus.",
    contextMinSequence: t2.contextMinSequence,
    stopped: false,
    draftProposal: delProposal,
  });

  const delConfirmed = await confirmChatAction(
    pool,
    owner,
    comp2.savedAction.id,
    1,
    now,
  );
  assert.equal(delConfirmed.status, "confirmed");
  const {
    rows: [deletedCheck],
  } = await pool.query("SELECT id FROM transactions WHERE id = $1", [
    existingTx.id,
  ]);
  assert.equal(deletedCheck, undefined);

  const p3 = randomUUID();
  const t3 = await prepareChatTurn(
    pool,
    owner,
    privId,
    { id: p3, body: "Catat jajan 10rb Tunai" },
    { aiAvailable: true, now },
  );
  const c3Client = await pool.connect();
  const c3Proposal = await buildCreateTransactionDraftProposal(
    c3Client,
    householdId,
    { type: "expense", amount: 10000, accountId: tunaiId, note: "Jajan" },
    now,
  );
  c3Client.release();
  const comp3 = await completeChatAiRun(pool, owner, {
    runId: t3.runId,
    conversationId: privId,
    sourceMessageId: p3,
    body: "Tinjau jajan.",
    contextMinSequence: t3.contextMinSequence,
    stopped: false,
    draftProposal: c3Proposal,
  });
  const cancelled = await cancelChatAction(
    pool,
    owner,
    comp3.savedAction.id,
    1,
    now,
  );
  assert.equal(cancelled.status, "cancelled");

  await deleteChatMessage(pool, owner, privId, p3);
  await deletePrivateChat(pool, owner, privId);

  const { rows: auditRows } = await pool.query(
    "SELECT outcome FROM chat_action_audits WHERE household_id = $1",
    [householdId],
  );
  assert.ok(auditRows.some((r) => r.outcome === "confirmed"));
  assert.ok(auditRows.some((r) => r.outcome === "cancelled"));
  assert.ok(auditRows.some((r) => r.outcome === "expired"));
});

test("Chat actions handle non-expired stale refresh, opening expense rules, and message/private chat deletion cleanup", async (t) => {
  const pool = await setupIsolatedDb(t);
  const { householdId, owner, member, bcaId, tunaiId } =
    await seedHousehold(pool);
  const now = new Date("2026-12-24T10:00:00+07:00");
  const familyId = await openChat(pool, owner, { kind: "family" });

  const stalePrompt = randomUUID();
  const staleTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: stalePrompt, body: "@AI catat belanja 100rb BCA", askAi: true },
    { aiAvailable: true, now },
  );
  const c1 = await pool.connect();
  const staleProposal = await buildCreateTransactionDraftProposal(
    c1,
    householdId,
    { type: "expense", amount: 100000, accountId: bcaId, note: "Belanja" },
    now,
  );
  c1.release();
  const staleComp = await completeChatAiRun(pool, owner, {
    runId: staleTurn.runId,
    conversationId: familyId,
    sourceMessageId: stalePrompt,
    body: "Draf belanja siap.",
    contextMinSequence: staleTurn.contextMinSequence,
    stopped: false,
    draftProposal: staleProposal,
  });

  await createHouseholdManualTransaction(
    pool,
    householdId,
    member.userId,
    {
      type: "expense",
      amount: 50000,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      accountId: bcaId,
      occurredAt: now.toISOString(),
    },
    now,
  );

  const staleOutcome = await confirmChatAction(
    pool,
    owner,
    staleComp.savedAction.id,
    1,
    new Date(now.getTime() + 60_000),
  );
  assert.equal(staleOutcome.status, "refreshed");
  assert.equal(staleOutcome.reason, "stale");
  assert.equal(staleOutcome.action.version, 2);

  const staleConfirmed = await confirmChatAction(
    pool,
    owner,
    staleComp.savedAction.id,
    2,
    new Date(now.getTime() + 90_000),
  );
  assert.equal(staleConfirmed.status, "confirmed");

  const delMsgPrompt = randomUUID();
  const delMsgTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: delMsgPrompt, body: "@AI catat parkir 5rb Tunai", askAi: true },
    { aiAvailable: true, now },
  );
  const c2 = await pool.connect();
  const delMsgProposal = await buildCreateTransactionDraftProposal(
    c2,
    householdId,
    { type: "expense", amount: 5000, accountId: tunaiId, note: "Parkir" },
    now,
  );
  c2.release();
  const delMsgComp = await completeChatAiRun(pool, owner, {
    runId: delMsgTurn.runId,
    conversationId: familyId,
    sourceMessageId: delMsgPrompt,
    body: "Draf parkir siap.",
    contextMinSequence: delMsgTurn.contextMinSequence,
    stopped: false,
    draftProposal: delMsgProposal,
  });

  await deleteChatMessage(pool, owner, familyId, delMsgPrompt);
  const afterDelMsg = await readChatActionById(
    pool,
    owner,
    delMsgComp.savedAction.id,
  );
  assert.equal(afterDelMsg.status, "cancelled");

  const openingTx = await createHouseholdManualTransaction(
    pool,
    householdId,
    owner.userId,
    {
      type: "expense",
      amount: 50000,
      categoryGroup: "operasional",
      subCategory: "Makan & Minuman",
      accountId: tunaiId,
      occurredAt: new Date("2026-12-20T10:00:00+07:00").toISOString(),
      note: "Pengeluaran awal",
    },
    now,
  );
  await pool.query(
    `INSERT INTO household_onboarding (household_id, next_step, draft_data, primary_account_id, included_opening_expense_id, completed_at)
     VALUES ($1, NULL, NULL, $2, $3, now())`,
    [householdId, tunaiId, openingTx.id],
  );
  await pool.query(
    "UPDATE accounts SET balance = 500000, opening_balance = 550000 WHERE id = $1",
    [tunaiId],
  );

  const openClient = await pool.connect();
  try {
    await assert.rejects(
      () =>
        buildUpdateTransactionDraftProposal(
          openClient,
          householdId,
          { transactionId: openingTx.id, accountId: bcaId },
          now,
        ),
      (err) => err.status === 400,
    );
    await assert.rejects(
      () =>
        buildUpdateTransactionDraftProposal(
          openClient,
          householdId,
          { transactionId: openingTx.id, type: "income" },
          now,
        ),
      (err) => err.status === 400,
    );
  } finally {
    openClient.release();
  }

  const privId = randomUUID();
  const pOpen = randomUUID();
  const tOpen = await prepareChatTurn(
    pool,
    owner,
    privId,
    { id: pOpen, body: "Ubah pengeluaran awal jadi 70rb", createPrivate: true },
    { aiAvailable: true, now },
  );
  const c3 = await pool.connect();
  const openUpdProposal = await buildUpdateTransactionDraftProposal(
    c3,
    householdId,
    { transactionId: openingTx.id, amount: 70000 },
    now,
  );
  c3.release();
  const compOpen = await completeChatAiRun(pool, owner, {
    runId: tOpen.runId,
    conversationId: privId,
    sourceMessageId: pOpen,
    body: "Tinjau ubah pengeluaran awal.",
    contextMinSequence: tOpen.contextMinSequence,
    stopped: false,
    draftProposal: openUpdProposal,
  });
  const confOpen = await confirmChatAction(
    pool,
    owner,
    compOpen.savedAction.id,
    1,
    now,
  );
  assert.equal(confOpen.status, "confirmed");
  const {
    rows: [tunaiAfterOpenUpd],
  } = await pool.query(
    "SELECT balance::text, opening_balance::text FROM accounts WHERE id = $1",
    [tunaiId],
  );
  assert.equal(Number(tunaiAfterOpenUpd.balance), 500000);
  assert.equal(Number(tunaiAfterOpenUpd.opening_balance), 570000);

  const pPrivPending = randomUUID();
  const tPrivPending = await prepareChatTurn(
    pool,
    owner,
    privId,
    { id: pPrivPending, body: "Catat jajan 15rb Tunai" },
    { aiAvailable: true, now },
  );
  const c4 = await pool.connect();
  const privPendingProposal = await buildCreateTransactionDraftProposal(
    c4,
    householdId,
    { type: "expense", amount: 15000, accountId: tunaiId, note: "Jajan" },
    now,
  );
  c4.release();
  const compPrivPending = await completeChatAiRun(pool, owner, {
    runId: tPrivPending.runId,
    conversationId: privId,
    sourceMessageId: pPrivPending,
    body: "Draf jajan siap.",
    contextMinSequence: tPrivPending.contextMinSequence,
    stopped: false,
    draftProposal: privPendingProposal,
  });

  await deletePrivateChat(pool, owner, privId);

  const {
    rows: [savedTxStillThere],
  } = await pool.query(
    "SELECT id, amount::text FROM transactions WHERE id = $1",
    [openingTx.id],
  );
  assert.equal(Number(savedTxStillThere.amount), 70000);

  const { rows: privAudits } = await pool.query(
    "SELECT outcome FROM chat_action_audits WHERE action_id = $1",
    [compPrivPending.savedAction.id],
  );
  assert.ok(privAudits.some((r) => r.outcome === "cancelled"));
});

test("Chat AI keeps simulation, 'ya', and stopped streams free of persisted drafts", async (t) => {
  const pool = await setupIsolatedDb(t);
  const { householdId, owner, bcaId } = await seedHousehold(pool);
  const privId = randomUUID();
  const now = new Date("2026-12-24T10:00:00+07:00");

  const simPrompt = randomUUID();
  const simTurn = await prepareChatTurn(
    pool,
    owner,
    privId,
    {
      id: simPrompt,
      body: "Kalau makan siang 48rb tiap hari?",
      createPrivate: true,
    },
    { aiAvailable: true, now },
  );
  const simReply = await generateChatAiReply({
    contextMessages: simTurn.contextMessages,
    householdName: simTurn.household.name,
    roomKind: simTurn.roomKind,
    role: owner.role,
    timezone: simTurn.household.timezone,
    cutoffDay: simTurn.household.cutoffDay,
    toolContext: { pool, member: owner, now },
    streamProvider: async function* () {
      yield { text: "Dalam 30 hari totalnya sekitar Rp1.440.000." };
    },
  });
  assert.equal(simReply.draftProposal, null);

  const abortController = new AbortController();
  const stopReply = await generateChatAiReply({
    contextMessages: simTurn.contextMessages,
    householdName: simTurn.household.name,
    roomKind: simTurn.roomKind,
    role: owner.role,
    timezone: simTurn.household.timezone,
    cutoffDay: simTurn.household.cutoffDay,
    toolContext: { pool, member: owner, now },
    abortSignal: abortController.signal,
    streamProvider: async function* () {
      yield {
        functionCalls: [
          {
            name: "prepare_create_transaction_draft",
            args: {
              type: "expense",
              amount: 30000,
              accountId: bcaId,
              note: "Parkir",
            },
          },
        ],
      };
      abortController.abort();
    },
  });
  assert.equal(stopReply.stopped, true);
  assert.equal(stopReply.draftProposal, null);

  const { rows: actionCount } = await pool.query(
    "SELECT count(*)::int AS cnt FROM chat_actions WHERE household_id = $1",
    [householdId],
  );
  assert.equal(actionCount[0].cnt, 0);
});
