import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import test from "node:test";
import { Pool } from "pg";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/"))
      return nextResolve(
        new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href,
        context,
      );
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.(ts|js|mjs)$/.test(specifier) &&
      context.parentURL?.endsWith(".ts")
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { provisionGoogleAccount } = await import("../src/lib/googleAccount.ts");
const { createHouseholdAccount } = await import("../src/lib/assetsLedger.ts");
const { createHouseholdManualTransaction } = await import(
  "../src/lib/transactionsLedger.ts"
);
const { configureHouseholdMonthlyBudget } = await import(
  "../src/lib/budgetsLedger.ts"
);
const {
  listNotifications,
  markNotificationsRead,
  updateNotificationSettings,
  readNotificationSettings,
} = await import("../src/lib/notificationsLedger.ts");
const { notificationListSchema } = await import(
  "../src/schemas/notification.schema.ts"
);

test("Notification Center groups family activity, respects preferences, and paginates searchable history", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgresql://rumta:rumta_local@127.0.0.1:5432/rumta",
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_notifications_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString: url.href });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
  });
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    for (const file of (await readdir("database/migrations"))
      .filter((n) => n.endsWith(".sql"))
      .sort()) {
      await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
    }
    const owner = await provisionGoogleAccount(pool, {
      subject: "notification-owner",
      email: "owner@example.test",
      fullname: "Owner",
    });
    const member = await provisionGoogleAccount(pool, {
      subject: "notification-member",
      email: "member@example.test",
      fullname: "Dimas",
    });
    await pool.query(
      "INSERT INTO household_members (id,household_id,user_id,role) VALUES ($1,$2,$3,'member')",
      [randomUUID(), owner.householdId, member.userId],
    );
    const now = new Date();
    const account = await createHouseholdAccount(
      pool,
      owner.householdId,
      {
        kind: "bank",
        name: "Bank QA",
        shortCode: "QA",
        subtitle: "",
        balance: 1000000,
        includeInNetWorth: true,
      },
      now,
      owner.userId,
    );
    const record = (userId, amount, note) =>
      createHouseholdManualTransaction(
        pool,
        owner.householdId,
        userId,
        {
          type: "expense",
          categoryGroup: "operasional",
          subCategory: "Makan & Minuman",
          amount,
          accountId: account.id,
          occurredAt: now.toISOString(),
          note,
        },
        now,
      );
    await configureHouseholdMonthlyBudget(
      pool,
      owner.householdId,
      { operasional: 100000, cicilan: 0, pendidikan: 0, saving: 0 },
      now,
    );
    const revision = async (householdId) => {
      const result = await pool.query(
        "SELECT revision FROM household_sync_revisions WHERE household_id = $1",
        [householdId],
      );
      return BigInt(result.rows[0]?.revision ?? 0);
    };
    const otherRevision = await revision(member.householdId);
    const beforeOwner = await revision(owner.householdId);
    const rollbackClient = await pool.connect();
    try {
      await rollbackClient.query("BEGIN");
      await rollbackClient.query(
        "UPDATE accounts SET balance = balance + 1 WHERE id = $1",
        [account.id],
      );
      await rollbackClient.query("ROLLBACK");
    } finally {
      rollbackClient.release();
    }
    assert.equal(await revision(owner.householdId), beforeOwner);
    await record(owner.userId, 10000, "Catatan sendiri");
    assert.ok((await revision(owner.householdId)) > beforeOwner);
    const beforeMember = await revision(owner.householdId);
    await record(member.userId, 35000, "Makan");
    await record(member.userId, 35000, "Bensin");
    assert.ok((await revision(owner.householdId)) > beforeMember);
    assert.equal(await revision(member.householdId), otherRevision);
    const current = () =>
      listNotifications(
        pool,
        owner.householdId,
        owner.userId,
        { view: "recent" },
        new Date(),
      );
    const first = await Promise.all([current(), current()]);
    const grouped = first[0].items.filter((item) => item.badgeCode === "TX");
    assert.equal(grouped.length, 1);
    assert.equal(grouped[0].title, "2 transaksi baru dari Dimas");
    assert.equal(
      first[1].items.filter((item) => item.badgeCode === "TX").length,
      1,
    );
    assert.ok(
      first[0].items.some((item) => item.title.includes("mendekati batas")),
    );
    const beforeRead = await revision(owner.householdId);
    await markNotificationsRead(
      pool,
      owner.householdId,
      owner.userId,
      grouped[0].id,
    );
    assert.ok((await revision(owner.householdId)) > beforeRead);
    assert.equal(
      (await current()).items.find((item) => item.id === grouped[0].id).unread,
      false,
    );
    await record(member.userId, 25000, "Belanja");
    const next = await current();
    assert.equal(
      next.items.find((item) => item.id === grouped[0].id).title,
      "3 transaksi baru dari Dimas",
    );
    assert.equal(
      next.items.find((item) => item.id === grouped[0].id).unread,
      true,
    );
    assert.equal(next.budgetAlerts.length, 1);
    assert.equal(
      next.items.some((item) => item.id === next.budgetAlerts[0].id),
      false,
    );
    await updateNotificationSettings(pool, owner.userId, {
      familyActivity: false,
      budgetAlerts: false,
    });
    await record(member.userId, 1000, "Kopi");
    const paused = await current();
    assert.equal(paused.budgetAlerts.length, 0);
    assert.equal(
      paused.items.find((item) => item.id === grouped[0].id).title,
      "3 transaksi baru dari Dimas",
    );
    assert.equal(
      (await readNotificationSettings(pool, owner.userId)).familyActivity,
      false,
    );
    assert.equal(
      (await readNotificationSettings(pool, member.userId)).familyActivity,
      true,
    );
    await assert.rejects(
      markNotificationsRead(
        pool,
        owner.householdId,
        member.userId,
        grouped[0].id,
      ),
      { status: 404 },
    );
    assert.equal(
      (
        await listNotifications(pool, member.householdId, member.userId, {
          view: "history",
        })
      ).unreadCount,
      0,
    );
    const legacyId = randomUUID();
    await pool.query(
      "INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href) VALUES ($1,$2,$3,'system','TX','Transaksi tercatat','Catatan sendiri lama','/transactions/old')",
      [legacyId, owner.householdId, owner.userId],
    );
    assert.equal(
      (await current()).items.some((item) => item.id === legacyId),
      false,
    );
    assert.equal(
      (
        await listNotifications(pool, owner.householdId, owner.userId, {
          view: "history",
          search: "Catatan sendiri lama",
        })
      ).items[0].id,
      legacyId,
    );
    const ids = [];
    for (let i = 0; i < 45; i++) {
      const id = randomUUID();
      ids.push(id);
      await pool.query(
        `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
        VALUES ($1,$2,$3,'ai','AI','Riwayat lama',$4,'/analytics','2020-03-14T10:00:00.123456Z')`,
        [id, owner.householdId, owner.userId, `Arsip pencarian ${i}`],
      );
    }
    await pool.query("UPDATE notifications SET is_read=true WHERE id=$1", [
      ids[0],
    ]);
    const recent = await current();
    assert.ok(recent.items.length <= 10);
    assert.equal(
      recent.items.some((item) => item.title === "Riwayat lama"),
      false,
    );
    assert.ok(recent.unreadCount >= 44);
    const params = {
      view: "history",
      category: "ai",
      search: "  Arsip pencarian ",
      from: "2020-03-14",
      to: "2020-03-14",
      readStatus: "unread",
    };
    const received = [];
    let cursor;
    do {
      const result = await listNotifications(
        pool,
        owner.householdId,
        owner.userId,
        { ...params, cursor },
      );
      assert.ok(result.items.length <= 20);
      received.push(...result.items.map((item) => item.id));
      cursor = result.nextCursor;
      if (cursor)
        assert.ok(
          notificationListSchema.safeParse({ ...params, cursor }).success,
        );
    } while (cursor);
    assert.equal(received.length, 44);
    assert.equal(new Set(received).size, 44);
    assert.ok(received.every((id) => ids.includes(id) && id !== ids[0]));
    assert.equal(
      (
        await listNotifications(pool, owner.householdId, owner.userId, {
          ...params,
          readStatus: "read",
        })
      ).items.length,
      1,
    );
    await markNotificationsRead(pool, owner.householdId, owner.userId);
    assert.equal(
      (
        await listNotifications(pool, owner.householdId, owner.userId, {
          view: "history",
        })
      ).unreadCount,
      0,
    );
  } finally {
    await pool.end();
    try {
      await admin.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await admin.end();
    }
  }
});
