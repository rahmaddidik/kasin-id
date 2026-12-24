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
  saveAssistantMessage,
  completeChatAiRun,
  shouldTriggerAi,
} = await import("../src/lib/chatLedger.ts");

const { prepareChatTurn, readChatQuota, finishChatAiRun, stopActiveChatRuns } =
  await import("../src/lib/chatQuota.ts");

const { executeChatTool } = await import("../src/lib/chatTools.ts");
const { generateChatAiReply } = await import("../src/lib/chatAi.ts");
const { chatService } = await import("../src/services/chat.service.ts");

async function setupIsolatedDb(t) {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_chatai_${randomUUID().replaceAll("-", "")}`;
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

test("Chat AI enforces trigger rules, context visibility boundaries, cascade delete, and atomic quotas", async (t) => {
  const pool = await setupIsolatedDb(t);
  const householdId = randomUUID();
  const owner = { householdId, userId: randomUUID(), role: "owner" };
  const member = { householdId, userId: randomUUID(), role: "member" };
  const other = {
    householdId: randomUUID(),
    userId: randomUUID(),
    role: "owner",
  };

  await pool.query(
    "INSERT INTO households(id, name, timezone, cutoff_day) VALUES ($1, 'Keluarga Uji', 'Asia/Jakarta', 25), ($2, 'Lain', 'Asia/Jakarta', 1)",
    [householdId, other.householdId],
  );
  for (const actor of [owner, member, other]) {
    await pool.query(
      "INSERT INTO users(id, google_subject, email, fullname) VALUES ($1, $2, $3, $4)",
      [actor.userId, actor.userId, `${actor.userId}@example.test`, actor.role],
    );
    await pool.query(
      "INSERT INTO household_members(id, household_id, user_id, role) VALUES ($1, $2, $3, $4)",
      [randomUUID(), actor.householdId, actor.userId, actor.role],
    );
  }

  assert.equal(shouldTriggerAi("private", "halo", false, null), true);
  assert.equal(shouldTriggerAi("family", "halo semua", false, null), false);
  assert.equal(shouldTriggerAi("family", "@ai cek budget", false, null), true);
  assert.equal(shouldTriggerAi("family", "cek @AI dong", false, null), true);
  assert.equal(shouldTriggerAi("family", "cek budget", true, null), true);
  assert.equal(shouldTriggerAi("family", "setuju", false, "assistant"), true);

  const familyId = await openChat(pool, owner, { kind: "family" });
  const now = new Date("2026-12-24T10:00:00+07:00");

  const plainTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: randomUUID(), body: "Sudah makan siang?" },
    { aiAvailable: true, now },
  );
  assert.equal(plainTurn.mode, "message");

  const preJoinPromptId = randomUUID();
  const preJoinTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: preJoinPromptId, body: "@AI berapa saldo?" },
    { aiAvailable: true, now: new Date("2026-12-24T10:01:00+07:00") },
  );
  assert.equal(preJoinTurn.mode, "ai");
  const preJoinAi = await saveAssistantMessage(pool, owner, {
    conversationId: familyId,
    sourceMessageId: preJoinPromptId,
    body: "Saldo Rp1.000.000",
    contextMinSequence: preJoinTurn.contextMinSequence,
  });
  await finishChatAiRun(pool, preJoinTurn.runId, {
    status: "completed",
    assistantMessageId: preJoinAi.id,
  });

  await pool.query(
    "DELETE FROM household_members WHERE household_id = $1 AND user_id = $2",
    [householdId, member.userId],
  );
  await pool.query(
    "INSERT INTO household_members(id, household_id, user_id, role) VALUES ($1, $2, $3, 'member')",
    [randomUUID(), householdId, member.userId],
  );

  const afterJoinPromptId = randomUUID();
  const afterJoinTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: afterJoinPromptId, body: "@AI lanjutkan analisis" },
    { aiAvailable: true, now: new Date("2026-12-24T10:02:00+07:00") },
  );
  assert.equal(afterJoinTurn.mode, "ai");
  const leakingAi = await saveAssistantMessage(pool, owner, {
    conversationId: familyId,
    sourceMessageId: afterJoinPromptId,
    body: "Analisis berdasarkan data sebelum member bergabung",
    contextMinSequence: preJoinTurn.contextMinSequence,
  });
  await finishChatAiRun(pool, afterJoinTurn.runId, {
    status: "completed",
    assistantMessageId: leakingAi.id,
  });

  const memberView = await readChatRoom(pool, member, familyId, { limit: 50 });
  assert.equal(
    memberView.messages.some((m) => m.id === leakingAi.id),
    false,
  );

  await deleteChatMessage(pool, owner, familyId, preJoinPromptId);
  const ownerViewAfterDelete = await readChatRoom(pool, owner, familyId, {
    limit: 50,
  });
  assert.equal(
    ownerViewAfterDelete.messages.some((m) => m.id === preJoinAi.id),
    false,
  );

  const privId = randomUUID();
  const privMsgId = randomUUID();
  const [t1, t2] = await Promise.allSettled([
    prepareChatTurn(
      pool,
      member,
      privId,
      { id: privMsgId, body: "Simulasi nabung", createPrivate: true },
      { aiAvailable: true, now: new Date("2026-12-24T10:05:00+07:00") },
    ),
    prepareChatTurn(
      pool,
      member,
      privId,
      { id: privMsgId, body: "Simulasi nabung", createPrivate: true },
      { aiAvailable: true, now: new Date("2026-12-24T10:05:00+07:00") },
    ),
  ]);
  assert.equal(t1.status, "fulfilled");
  assert.equal(t2.status, "rejected");
  assert.equal(t2.reason.status, 409);

  await finishChatAiRun(pool, t1.value.runId, { status: "failed" });
  const retryTurn = await prepareChatTurn(
    pool,
    member,
    privId,
    { id: privMsgId, body: "Simulasi nabung" },
    { aiAvailable: true, now: new Date("2026-12-24T10:05:10+07:00") },
  );
  assert.equal(retryTurn.mode, "ai");
  const privAi = await saveAssistantMessage(pool, member, {
    conversationId: privId,
    sourceMessageId: privMsgId,
    body: "Hasil simulasi",
    contextMinSequence: retryTurn.contextMinSequence,
  });
  await finishChatAiRun(pool, retryTurn.runId, {
    status: "completed",
    assistantMessageId: privAi.id,
  });

  const quotaBeforeDelete = await readChatQuota(
    pool,
    member,
    true,
    new Date("2026-12-24T10:06:00+07:00"),
  );
  await deletePrivateChat(pool, member, privId);
  const quotaAfterDelete = await readChatQuota(
    pool,
    member,
    true,
    new Date("2026-12-24T10:06:00+07:00"),
  );
  assert.equal(quotaAfterDelete.userUsed, quotaBeforeDelete.userUsed);

  for (let i = 0; i < 5; i += 1) {
    const r = await prepareChatTurn(
      pool,
      member,
      familyId,
      { id: randomUUID(), body: `Pertanyaan ${i}`, askAi: true },
      {
        aiAvailable: true,
        now: new Date(`2026-12-24T10:06:0${i}+07:00`),
      },
    );
    await finishChatAiRun(pool, r.runId, { status: "completed" });
  }
  await assert.rejects(
    prepareChatTurn(
      pool,
      member,
      familyId,
      { id: randomUUID(), body: "Rate limit", askAi: true },
      { aiAvailable: true, now: new Date("2026-12-24T10:06:08+07:00") },
    ),
    { status: 429 },
  );

  const nextDay = new Date("2026-12-25T00:05:00+07:00");
  const nextDayQuota = await readChatQuota(pool, member, true, nextDay);
  assert.equal(nextDayQuota.userUsed, 0);

  for (let i = 0; i < 29; i += 1) {
    await pool.query(
      `INSERT INTO chat_ai_runs (id, household_id, conversation_id, conversation_key, user_id, prompt_message_id, quota_date, status, created_at)
       VALUES ($1, $2, $3, $3, $4, $5, '2026-12-25', 'completed', $6)`,
      [
        randomUUID(),
        householdId,
        familyId,
        member.userId,
        randomUUID(),
        new Date("2026-12-25T01:00:00+07:00"),
      ],
    );
  }
  const activeRun = await prepareChatTurn(
    pool,
    member,
    familyId,
    { id: randomUUID(), body: "Ke-30", askAi: true },
    { aiAvailable: true, now: new Date("2026-12-25T02:00:00+07:00") },
  );
  assert.equal(activeRun.mode, "ai");
  await stopActiveChatRuns(pool, member, familyId);

  await assert.rejects(
    prepareChatTurn(
      pool,
      member,
      familyId,
      { id: randomUUID(), body: "Ke-31", askAi: true },
      { aiAvailable: true, now: new Date("2026-12-25T02:05:00+07:00") },
    ),
    { status: 429 },
  );

  const familyWhenExhausted = await prepareChatTurn(
    pool,
    member,
    familyId,
    { id: randomUUID(), body: "Pesan keluarga biasa tetap jalan" },
    { aiAvailable: true, now: new Date("2026-12-25T02:06:00+07:00") },
  );
  assert.equal(familyWhenExhausted.mode, "message");
});

test("Chat AI read-only tools and Gemini stream orchestrator respect caps, totals, and aborts", async (t) => {
  const pool = await setupIsolatedDb(t);
  const householdId = randomUUID();
  const owner = { householdId, userId: randomUUID(), role: "owner" };
  const emptyHousehold = {
    householdId: randomUUID(),
    userId: owner.userId,
    role: "owner",
  };
  const now = new Date("2026-12-24T12:00:00+07:00");

  await pool.query(
    "INSERT INTO households(id, name, timezone, cutoff_day) VALUES ($1, 'Keluarga Data', 'Asia/Jakarta', 25), ($2, 'Buku Kosong', 'Asia/Jakarta', 1)",
    [householdId, emptyHousehold.householdId],
  );
  await pool.query(
    "INSERT INTO users(id, google_subject, email, fullname) VALUES ($1, $2, 'owner@example.test', 'Owner')",
    [owner.userId, owner.userId],
  );
  await pool.query(
    "INSERT INTO household_members(id, household_id, user_id, role) VALUES ($1, $2, $3, 'owner'), ($4, $5, $3, 'owner')",
    [
      randomUUID(),
      householdId,
      owner.userId,
      randomUUID(),
      emptyHousehold.householdId,
    ],
  );

  const bcaId = randomUUID();
  const tunaiId = randomUUID();
  await pool.query(
    `INSERT INTO accounts(id, household_id, kind, name, short_code, opening_balance, balance, include_in_net_worth)
     VALUES ($1, $3, 'bank', 'BCA', 'BCA', 5000000, 4400000, true),
            ($2, $3, 'cash', 'Tunai', 'TUN', 500000, 700000, true)`,
    [bcaId, tunaiId, householdId],
  );

  for (let i = 0; i < 12; i += 1) {
    await pool.query(
      `INSERT INTO transactions(id, household_id, created_by_user_id, type, category_group, sub_category, title, account_id, amount, occurred_at)
       VALUES ($1, $2, $3, 'expense', 'operasional', 'Makan', $4, $5, 50000, $6)`,
      [
        randomUUID(),
        householdId,
        owner.userId,
        `Makan ${i + 1}`,
        bcaId,
        new Date(`2026-12-20T0${i % 9}:00:00+07:00`),
      ],
    );
  }
  await pool.query(
    `INSERT INTO transactions(id, household_id, created_by_user_id, type, category_group, sub_category, title, account_id, target_account_id, amount, occurred_at)
     VALUES ($1, $2, $3, 'transfer', 'operasional', 'Transfer Aset', 'Tarik Tunai', $4, $5, 200000, $6)`,
    [randomUUID(), householdId, owner.userId, bcaId, tunaiId, now],
  );

  const searchRes = await executeChatTool(
    "search_transactions",
    { period: "month", page: 1 },
    { pool, member: owner, now },
  );
  assert.equal(searchRes.data.items.length, 10);
  assert.equal(searchRes.data.totalMatchedCount, 13);
  assert.equal(searchRes.data.hasMore, true);
  assert.equal(searchRes.data.totalExpense, 600000);
  assert.equal(searchRes.data.totalTransfer, 200000);
  assert.equal(searchRes.data.totalIncome, 0);
  assert.deepEqual(searchRes.data.subCategoryBreakdown, [
    {
      subCategory: "Makan",
      type: "expense",
      transactionCount: 12,
      totalAmount: 600000,
    },
    {
      subCategory: "Transfer Aset",
      type: "transfer",
      transactionCount: 1,
      totalAmount: 200000,
    },
  ]);

  const emptyOverview = await executeChatTool(
    "get_household_overview",
    { period: "month" },
    { pool, member: emptyHousehold, now },
  );
  assert.equal(emptyOverview.data.totalAssets, 0);

  const budgetRes = await executeChatTool(
    "get_monthly_budget",
    { monthsBack: 0 },
    { pool, member: owner, now },
  );
  assert.equal(budgetRes.data.cutoffDay, 25);

  const simRes = await executeChatTool(
    "run_financial_simulation",
    { scenario: "savings_goal", targetAmount: 6000000, months: 10 },
    { pool, member: owner, now },
  );
  assert.equal(simRes.data.requiredMonthlyDeposit, 600000);
  assert.equal(simRes.data.isSimulation, true);

  for (const toolName of [
    "get_planner_overview",
    "get_debt_overview",
    "get_asset_overview",
    "get_analytics_report",
    "get_app_guide",
  ]) {
    const res = await executeChatTool(
      toolName,
      toolName === "get_analytics_report"
        ? { period: "month", periodsCount: 2 }
        : {},
      { pool, member: owner, now },
    );
    assert.ok(res.data);
  }

  let callNumber = 0;
  const statuses = [];
  const deltas = [];
  const aiResult = await generateChatAiReply({
    contextMessages: [
      {
        id: randomUUID(),
        sequence: 1,
        role: "user",
        author: "Owner",
        body: "Berapa pengeluaran bulan ini?",
        replyToId: null,
        createdAt: now.toISOString(),
      },
    ],
    householdName: "Keluarga Data",
    roomKind: "private",
    role: "owner",
    timezone: "Asia/Jakarta",
    cutoffDay: 25,
    toolContext: { pool, member: owner, now },
    onStatus: (label) => statuses.push(label),
    onDelta: (text) => deltas.push(text),
    streamProvider: async function* ({ contents }) {
      callNumber += 1;
      if (callNumber === 1) {
        yield {
          parts: [
            {
              functionCall: {
                name: "search_transactions",
                args: { period: "month" },
              },
              thoughtSignature: "sig_test_123",
            },
          ],
          functionCalls: [
            { name: "search_transactions", args: { period: "month" } },
          ],
          usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20 },
        };
      } else {
        const modelTurn = contents.find((c) => c.role === "model");
        assert.equal(modelTurn?.parts?.[0]?.thoughtSignature, "sig_test_123");
        yield { text: "Pengeluaran bulan ini " };
        yield {
          text: "Rp600.000.",
          usageMetadata: { promptTokenCount: 140, candidatesTokenCount: 15 },
        };
      }
    },
  });

  assert.equal(aiResult.toolCallsCount, 1);
  assert.equal(aiResult.modelCallsCount, 2);
  assert.equal(aiResult.text, "Pengeluaran bulan ini Rp600.000.");
  assert.deepEqual(statuses, ["Mencari riwayat transaksi"]);
  assert.deepEqual(deltas, ["Pengeluaran bulan ini ", "Rp600.000."]);
  assert.equal(aiResult.stopped, false);

  const abortController = new AbortController();
  const stoppedResult = await generateChatAiReply({
    contextMessages: [
      {
        id: randomUUID(),
        sequence: 1,
        role: "user",
        author: "Owner",
        body: "Analisis",
        replyToId: null,
        createdAt: now.toISOString(),
      },
    ],
    householdName: "Keluarga Data",
    roomKind: "private",
    role: "owner",
    timezone: "Asia/Jakarta",
    cutoffDay: 25,
    toolContext: { pool, member: owner, now },
    abortSignal: abortController.signal,
    streamProvider: async function* () {
      yield { text: "Sebagian jawaban" };
      abortController.abort();
      yield { text: " yang terpotong" };
    },
  });
  assert.equal(stoppedResult.stopped, true);
});

test("Chat AI guards stop race, expired family room context, empty replies, and premature SSE disconnects", async (t) => {
  const pool = await setupIsolatedDb(t);
  const householdId = randomUUID();
  const owner = { householdId, userId: randomUUID(), role: "owner" };
  const now = new Date("2026-12-24T15:00:00+07:00");

  await pool.query(
    "INSERT INTO households(id, name, timezone, cutoff_day) VALUES ($1, 'Keluarga Guard', 'Asia/Jakarta', 1)",
    [householdId],
  );
  await pool.query(
    "INSERT INTO users(id, google_subject, email, fullname) VALUES ($1, $2, 'guard@example.test', 'Owner')",
    [owner.userId, owner.userId],
  );
  await pool.query(
    "INSERT INTO household_members(id, household_id, user_id, role) VALUES ($1, $2, $3, 'owner')",
    [randomUUID(), householdId, owner.userId],
  );

  const familyId = await openChat(pool, owner, { kind: "family" });

  const stopPromptId = randomUUID();
  const stopTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: stopPromptId, body: "@AI cek saldo" },
    { aiAvailable: true, now },
  );
  assert.equal(stopTurn.mode, "ai");

  await stopActiveChatRuns(pool, owner, familyId);
  const afterStop = await completeChatAiRun(pool, owner, {
    runId: stopTurn.runId,
    conversationId: familyId,
    sourceMessageId: stopPromptId,
    body: "Balasan terlambat setelah stop",
    contextMinSequence: stopTurn.contextMinSequence,
    stopped: false,
  });
  assert.equal(afterStop.finalStatus, "stopped");
  assert.equal(afterStop.savedMessage, null);

  await finishChatAiRun(pool, stopTurn.runId, {
    status: "failed",
    errorCode: "LATE_ERROR",
  });
  const {
    rows: [stopRunRow],
  } = await pool.query(
    "SELECT status, assistant_message_id FROM chat_ai_runs WHERE id = $1",
    [stopTurn.runId],
  );
  assert.equal(stopRunRow.status, "stopped");
  assert.equal(stopRunRow.assistant_message_id, null);

  const roomAfterStop = await readChatRoom(pool, owner, familyId, {
    limit: 50,
  });
  assert.equal(
    roomAfterStop.messages.some((m) => m.role === "assistant"),
    false,
  );

  const quotaBeforeEmpty = await readChatQuota(pool, owner, true, now);
  const emptyPromptId = randomUUID();
  const emptyTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: emptyPromptId, body: "@AI coba kosong" },
    {
      aiAvailable: true,
      now: new Date("2026-12-24T15:01:00+07:00"),
    },
  );
  assert.equal(emptyTurn.mode, "ai");
  const emptyCompletion = await completeChatAiRun(pool, owner, {
    runId: emptyTurn.runId,
    conversationId: familyId,
    sourceMessageId: emptyPromptId,
    body: "   ",
    contextMinSequence: emptyTurn.contextMinSequence,
    stopped: false,
  });
  assert.equal(emptyCompletion.finalStatus, "failed");
  assert.equal(emptyCompletion.savedMessage, null);

  const {
    rows: [emptyRunRow],
  } = await pool.query(
    "SELECT status, error_code FROM chat_ai_runs WHERE id = $1",
    [emptyTurn.runId],
  );
  assert.equal(emptyRunRow.status, "failed");
  assert.equal(emptyRunRow.error_code, "EMPTY_RESPONSE");

  const quotaAfterEmpty = await readChatQuota(
    pool,
    owner,
    true,
    new Date("2026-12-24T15:01:05+07:00"),
  );
  assert.equal(quotaAfterEmpty.userUsed, quotaBeforeEmpty.userUsed);

  await pool.query(
    "UPDATE chat_conversations SET last_activity_at = now() - interval '31 days' WHERE id = $1",
    [familyId],
  );
  const freshPromptId = randomUUID();
  const expiredTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: freshPromptId, body: "@AI pertanyaan setelah 31 hari" },
    {
      aiAvailable: true,
      now: new Date("2026-12-24T15:02:00+07:00"),
    },
  );
  assert.equal(expiredTurn.mode, "ai");
  assert.equal(expiredTurn.contextMessages.length, 1);
  assert.equal(
    expiredTurn.contextMessages[0].body,
    "@AI pertanyaan setelah 31 hari",
  );

  await stopActiveChatRuns(pool, owner, familyId);
  const retryTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: freshPromptId, body: "@AI pertanyaan setelah 31 hari" },
    {
      aiAvailable: true,
      now: new Date("2026-12-24T15:02:10+07:00"),
    },
  );
  assert.equal(retryTurn.mode, "ai");
  assert.notEqual(retryTurn.runId, expiredTurn.runId);

  const staleCompletion = await completeChatAiRun(pool, owner, {
    runId: expiredTurn.runId,
    conversationId: familyId,
    sourceMessageId: freshPromptId,
    body: "Balasan lama",
    contextMinSequence: expiredTurn.contextMinSequence,
    stopped: false,
  });
  assert.equal(staleCompletion.finalStatus, "stopped");
  assert.equal(staleCompletion.savedMessage, null);

  const retryCompletion = await completeChatAiRun(pool, owner, {
    runId: retryTurn.runId,
    conversationId: familyId,
    sourceMessageId: freshPromptId,
    body: "Balasan retry baru",
    contextMinSequence: retryTurn.contextMinSequence,
    stopped: false,
  });
  assert.equal(retryCompletion.finalStatus, "completed");
  assert.equal(retryCompletion.savedMessage?.body, "Balasan retry baru");

  const roomAfterRetry = await readChatRoom(pool, owner, familyId, {
    limit: 50,
  });
  assert.equal(roomAfterRetry.messages.at(-1)?.body, "Balasan retry baru");

  const quotaBeforePrivacy = await readChatQuota(
    pool,
    owner,
    true,
    new Date("2026-12-24T15:03:00+07:00"),
  );
  const privacyPromptId = randomUUID();
  const privacyTurn = await prepareChatTurn(
    pool,
    owner,
    familyId,
    { id: privacyPromptId, body: "@AI cek saat privasi" },
    {
      aiAvailable: true,
      now: new Date("2026-12-24T15:03:00+07:00"),
    },
  );
  assert.equal(privacyTurn.mode, "ai");
  await pool.query("UPDATE users SET privacy_masked = true WHERE id = $1", [
    owner.userId,
  ]);
  const privacyCompletion = await completeChatAiRun(pool, owner, {
    runId: privacyTurn.runId,
    conversationId: familyId,
    sourceMessageId: privacyPromptId,
    body: "Jawaban sensitif",
    contextMinSequence: privacyTurn.contextMinSequence,
    stopped: false,
  });
  assert.equal(privacyCompletion.finalStatus, "failed");
  assert.equal(privacyCompletion.errorCode, "PRIVACY_MASKED");
  assert.equal(privacyCompletion.savedMessage, null);
  const {
    rows: [privacyRunRow],
  } = await pool.query(
    "SELECT status, error_code FROM chat_ai_runs WHERE id = $1",
    [privacyTurn.runId],
  );
  assert.equal(privacyRunRow.status, "failed");
  assert.equal(privacyRunRow.error_code, "PRIVACY_MASKED");
  const quotaAfterPrivacy = await readChatQuota(
    pool,
    owner,
    true,
    new Date("2026-12-24T15:03:05+07:00"),
  );
  assert.equal(quotaAfterPrivacy.userUsed, quotaBeforePrivacy.userUsed);
  await pool.query("UPDATE users SET privacy_masked = false WHERE id = $1", [
    owner.userId,
  ]);

  const origFetch = globalThis.fetch;
  const encoder = new TextEncoder();
  try {
    globalThis.fetch = async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                `event: ack\ndata: ${JSON.stringify({ conversationId: familyId, messageId: freshPromptId })}\n\n`,
              ),
            );
            controller.enqueue(
              encoder.encode(
                `event: delta\ndata: ${JSON.stringify({ text: "Halo" })}\n\n`,
              ),
            );
            controller.close();
          },
        }),
        { headers: { "Content-Type": "text/event-stream; charset=utf-8" } },
      );

    let receivedError = null;
    const ackDisconnect = await chatService.sendStream(
      familyId,
      { id: freshPromptId, body: "@AI tes" },
      {
        onError: (err) => {
          receivedError = err;
        },
      },
      new AbortController().signal,
    );
    assert.equal(ackDisconnect.kind, "stream");
    assert.equal(ackDisconnect.incomplete, true);
    assert.ok(receivedError?.message);

    globalThis.fetch = async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.close();
          },
        }),
        { headers: { "Content-Type": "text/event-stream; charset=utf-8" } },
      );

    await assert.rejects(
      chatService.sendStream(
        familyId,
        { id: randomUUID(), body: "@AI tes tanpa ack" },
        {},
        new AbortController().signal,
      ),
      /Koneksi terputus/,
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});
