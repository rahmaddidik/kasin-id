import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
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
const { createHouseholdAiTransactions } = await import(
  "../src/lib/aiTransactionsLedger.ts"
);
const { queryHouseholdTransaction, listHouseholdTransactions } = await import(
  "../src/lib/transactionsQuery.ts"
);
const { queryDashboardSummary } = await import("../src/lib/dashboardQuery.ts");
const { normalizeGeminiDrafts, runGeminiExtraction } = await import(
  "../src/lib/geminiExtraction.ts"
);
const { parseVoiceWithGemini, parseReceiptWithGemini } = await import(
  "../src/lib/gemini.ts"
);
const { aiBatchCreateSchema, aiParseReceiptSchema, aiParseVoiceSchema } =
  await import("../src/schemas/ai.schema.ts");
const { isHouseholdBlobPathname } = await import("../src/lib/aiBlobPath.ts");

const now = new Date("2026-12-20T04:00:00Z");
const fixtureDraft = {
  title: "Belanja QA",
  merchant: "Toko QA",
  amount: 150_000,
  type: "expense",
  categoryGroup: "operasional",
  subCategory: "Groceries",
  confidence: 90,
  occurredAt: "2026-12-19",
  items: [{ name: "Beras", qtyLabel: "1x", amount: 150_000 }],
};

test("Gemini extraction validates media, normalizes accounts and dates, and never fabricates household fallback", async () => {
  const accounts = [
    { id: randomUUID(), name: "Bank QA", kind: "bank" },
    { id: randomUUID(), name: "Tunai QA", kind: "cash" },
  ];
  assert.equal(aiParseVoiceSchema.safeParse({}).success, false);
  assert.equal(
    aiParseVoiceSchema.safeParse({
      audioBase64: "YWJj",
      mimeType: "audio/webm",
    }).success,
    true,
  );
  assert.equal(
    aiParseVoiceSchema.safeParse({ audioBase64: "YWJj", mimeType: "image/png" })
      .success,
    false,
  );
  assert.equal(
    aiParseReceiptSchema.safeParse({ mode: "receipt" }).success,
    false,
  );
  assert.equal(
    aiParseReceiptSchema.safeParse({
      mode: "mutation",
      imageBase64: "YWJj",
      mimeType: "application/pdf",
    }).success,
    true,
  );
  assert.equal(
    aiParseReceiptSchema.safeParse({
      mode: "receipt",
      imageBase64: "YWJj",
      mimeType: "application/pdf",
    }).success,
    false,
  );
  assert.equal(
    aiParseReceiptSchema.safeParse({
      mode: "mutation",
      blobPathname: "ai-temp/home-1/mutasi.pdf",
      mimeType: "application/pdf",
    }).success,
    true,
  );
  assert.equal(
    aiParseReceiptSchema.safeParse({
      mode: "receipt",
      imageBase64: "YWJj",
      blobPathname: "ai-temp/home-1/struk.jpg",
      mimeType: "image/jpeg",
    }).success,
    false,
  );
  assert.equal(
    aiParseVoiceSchema.safeParse({
      blobPathname: "ai-temp/home-1/voice.webm",
      mimeType: "audio/webm",
    }).success,
    true,
  );
  assert.equal(
    aiParseVoiceSchema.safeParse({
      blobPathname: "../etc/passwd",
      mimeType: "audio/webm",
    }).success,
    false,
  );
  assert.equal(
    isHouseholdBlobPathname("ai-temp/home-1/file.pdf", "home-1"),
    true,
  );
  assert.equal(
    isHouseholdBlobPathname("ai-temp/home-2/file.pdf", "home-1"),
    false,
  );
  assert.equal(
    isHouseholdBlobPathname("ai-temp/home-1/../home-2/file.pdf", "home-1"),
    false,
  );
  const draft = normalizeGeminiDrafts(
    JSON.stringify({
      summary: "QA",
      drafts: [{ ...fixtureDraft, accountId: "unknown" }],
    }),
    "scan_ai",
    accounts,
    now,
    "qa.png",
  ).drafts[0];
  assert.equal(draft.accountId, "");
  assert.equal(draft.occurredAt, "2026-12-19T12:00:00+07:00");
  assert.equal(draft.receiptFilename, "qa.png");
  assert.equal(
    aiBatchCreateSchema.safeParse({ drafts: [draft] }).success,
    false,
  );

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  const originalFallback = process.env.GEMINI_FALLBACK_MODEL;
  try {
    delete process.env.GEMINI_API_KEY;
    await assert.rejects(
      parseVoiceWithGemini(
        { transcript: "Beli beras Rp150000" },
        { accounts, now },
      ),
      { status: 503 },
    );
    await assert.rejects(
      parseReceiptWithGemini(
        { mode: "receipt", imageBase64: "YWJj", mimeType: "image/png" },
        { accounts, now },
      ),
      { status: 503 },
    );
    process.env.GEMINI_API_KEY = "qa-synthetic-key";
    delete process.env.GEMINI_MODEL;
    delete process.env.GEMINI_FALLBACK_MODEL;
    const requests = [];
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init);
      assert.equal(
        new URL(request.url).hostname,
        "generativelanguage.googleapis.com",
      );
      const body = await request.json();
      requests.push({ url: request.url, body });
      const text =
        requests.length === 1
          ? "invalid json"
          : JSON.stringify({
              summary: "QA",
              transcript: "Beli beras seratus lima puluh ribu",
              drafts: [{ ...fixtureDraft, accountId: accounts[0].id }],
            });
      return Response.json({
        candidates: [
          {
            content: { role: "model", parts: [{ text }] },
            finishReason: "STOP",
          },
        ],
      });
    };
    const result = await parseVoiceWithGemini(
      { audioBase64: "YWJj", mimeType: "audio/webm" },
      { accounts, now },
    );
    assert.equal(result.engine, "gemini");
    assert.equal(result.drafts[0].accountId, accounts[0].id);
    assert.match(requests[0].url, /gemini-3\.5-flash-lite/);
    assert.match(requests[1].url, /gemini-3\.8-flash/);
    assert.equal(
      requests[0].body.contents[0].parts[1].inlineData.mimeType,
      "audio/webm",
    );
    assert.equal(
      requests[0].body.generationConfig.responseMimeType,
      "application/json",
    );
    assert.ok(requests[0].body.generationConfig.responseJsonSchema);
    const receipt = await parseReceiptWithGemini(
      {
        mode: "receipt",
        imageBase64: "YWJj",
        mimeType: "image/png",
        filename: "qa.png",
      },
      { accounts, now },
    );
    assert.equal(receipt.drafts[0].source, "scan_ai");
    assert.equal(receipt.drafts[0].receiptFilename, "qa.png");
    assert.equal(
      requests[2].body.contents[0].parts[1].inlineData.mimeType,
      "image/png",
    );
    globalThis.fetch = async () =>
      Response.json({
        candidates: [
          {
            content: {
              role: "model",
              parts: [
                {
                  text: JSON.stringify({
                    summary: "Tidak terbaca",
                    drafts: [],
                  }),
                },
              ],
            },
            finishReason: "STOP",
          },
        ],
      });
    await assert.rejects(
      runGeminiExtraction({
        promptText: "QA",
        source: "scan_ai",
        accounts,
        now,
      }),
      { status: 422 },
    );
  } finally {
    globalThis.fetch = originalFetch;
    for (const [name, value] of [
      ["GEMINI_API_KEY", originalKey],
      ["GEMINI_MODEL", originalModel],
      ["GEMINI_FALLBACK_MODEL", originalFallback],
    ]) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test("AI batch saves confirmed transactions and receipt items atomically, and retries cannot duplicate balances", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgresql://rumta:rumta_local@127.0.0.1:5432/rumta",
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_ai_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString: url.href });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
  });
  let created = false;
  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    created = true;
    const migrations = (await readdir("database/migrations"))
      .filter((name) => name.endsWith(".sql"))
      .sort();
    for (const file of migrations) {
      await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
    }
    const owner = await provisionGoogleAccount(pool, {
      subject: "ai-owner",
      email: "ai-owner@example.test",
      fullname: "QA Owner",
    });
    const other = await provisionGoogleAccount(pool, {
      subject: "ai-other",
      email: "ai-other@example.test",
      fullname: "QA Other",
    });
    const createAccount = (identity, name, balance) =>
      createHouseholdAccount(
        pool,
        identity.householdId,
        {
          kind: "bank",
          name,
          shortCode: name.slice(0, 2),
          subtitle: "",
          balance,
          includeInNetWorth: true,
        },
        now,
        identity.userId,
      );
    const bank = await createAccount(owner, "QA Bank", 1_000_000);
    const saving = await createAccount(owner, "QA Saving", 0);
    const foreign = await createAccount(other, "QA Foreign", 300_000);
    const accounts = [bank, saving];
    const expense = normalizeGeminiDrafts(
      JSON.stringify({
        summary: "",
        drafts: [
          {
            ...fixtureDraft,
            accountId: bank.id,
            occurredAt: now.toISOString(),
          },
        ],
      }),
      "scan_ai",
      accounts,
      now,
      "qa.png",
    ).drafts[0];
    const income = {
      ...expense,
      id: randomUUID(),
      type: "income",
      categoryGroup: "saving",
      subCategory: "Gaji Bulanan",
      title: "Gaji",
      merchant: "",
      amount: 300_000,
      source: "voice_ai",
      items: undefined,
      receiptFilename: undefined,
    };
    const transfer = {
      ...income,
      id: randomUUID(),
      type: "transfer",
      categoryGroup: "operasional",
      subCategory: "Transfer Aset",
      title: "Transfer internal",
      amount: 200_000,
      targetAccountId: saving.id,
    };
    const drafts = [expense, income, transfer];
    const commit = (entries) =>
      createHouseholdAiTransactions(
        pool,
        owner.householdId,
        owner.userId,
        entries,
        now,
      );
    const [first, retry] = await Promise.all([commit(drafts), commit(drafts)]);
    assert.deepEqual(
      first.map((t) => t.id),
      retry.map((t) => t.id),
    );
    assert.equal(first[0].items[0].name, "Beras");
    assert.equal(first[0].receiptFilename, "qa.png");
    assert.equal(first[0].ocrConfidence, 90);
    const overview = await readAssetOverview(pool, owner.householdId);
    assert.equal(
      overview.accounts.find((a) => a.id === bank.id).balance,
      950_000,
    );
    assert.equal(
      overview.accounts.find((a) => a.id === saving.id).balance,
      200_000,
    );
    const summary = await queryDashboardSummary(
      pool,
      owner.householdId,
      owner.userId,
      "month",
      now,
    );
    assert.equal(summary.totalIncome, 1_300_000);
    assert.equal(summary.totalExpense, 150_000);
    assert.equal(summary.totalAssets, 1_150_000);
    assert.equal(
      (
        await queryHouseholdTransaction(
          pool,
          owner.householdId,
          expense.id,
          now,
        )
      ).source,
      "scan_ai",
    );
    await assert.rejects(commit([{ ...expense, amount: 100_000 }]), {
      status: 409,
    });
    await assert.rejects(commit([expense, { ...income, id: randomUUID() }]), {
      status: 409,
    });
    await assert.rejects(
      commit([
        { ...income, id: randomUUID() },
        { ...expense, id: randomUUID(), amount: 9_000_000 },
      ]),
      { status: 400 },
    );
    await assert.rejects(
      commit([{ ...expense, id: randomUUID(), accountId: foreign.id }]),
      { status: 404 },
    );
    await assert.rejects(
      commit([{ ...transfer, id: randomUUID(), targetAccountId: foreign.id }]),
      { status: 404 },
    );
    await assert.rejects(commit([transfer, transfer]), { status: 400 });
    await assert.rejects(
      commit([{ ...transfer, id: randomUUID(), targetAccountId: bank.id }]),
      { status: 400 },
    );
    assert.equal(
      (await readAssetOverview(pool, owner.householdId)).totalNetWorth,
      1_150_000,
    );
    assert.equal(
      (await readAssetOverview(pool, other.householdId)).totalNetWorth,
      300_000,
    );
    const list = await listHouseholdTransactions(
      pool,
      owner.householdId,
      { source: "scan_ai" },
      now,
    );
    assert.equal(list.totalCount, 1);
    assert.equal(
      (
        await listHouseholdTransactions(
          pool,
          owner.householdId,
          { source: "voice_ai" },
          now,
        )
      ).totalCount,
      2,
    );
  } finally {
    await pool.end();
    if (created) await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
