import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { Pool } from "pg";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(process.cwd(), "src", specifier.slice(2));
      const tsPath = `${target}.ts`;
      if (existsSync(tsPath)) {
        return nextResolve(pathToFileURL(tsPath).href, context);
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
  listChatHistory,
  readChatRoom,
  readChatRevision,
  sendChatMessage,
  deleteChatMessage,
  deletePrivateChat,
} = await import("../src/lib/chatLedger.ts");

test("Chat isolates private rooms, enforces membership boundaries, and deduplicates concurrent writes", async (t) => {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_chat_${randomUUID().replaceAll("-", "")}`;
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
  const householdId = randomUUID();
  const owner = { householdId, userId: randomUUID(), role: "owner" };
  const member = { householdId, userId: randomUUID(), role: "member" };
  const other = { ...owner, householdId: randomUUID() };
  const join = (actor) =>
    pool.query(
      "INSERT INTO household_members(id,household_id,user_id,role) VALUES ($1,$2,$3,$4)",
      [randomUUID(), actor.householdId, actor.userId, actor.role],
    );
  const leave = () =>
    pool.query(
      "DELETE FROM household_members WHERE household_id=$1 AND user_id=$2",
      [householdId, member.userId],
    );
  const get = (actor, id, page = { limit: 50 }) =>
    readChatRoom(pool, actor, id, page);
  const history = (actor) =>
    listChatHistory(pool, actor, { offset: 0, limit: 30 });
  const family = (actor) => openChat(pool, actor, { kind: "family" });
  const send = (actor, id, body, replyToId) =>
    sendChatMessage(pool, actor, id, { id: randomUUID(), body, replyToId });

  await pool.query(
    "INSERT INTO households(id,name) VALUES ($1,'Family'),($2,'Other')",
    [householdId, other.householdId],
  );
  for (const actor of [owner, member]) {
    await pool.query(
      "INSERT INTO users(id,google_subject,email,fullname) VALUES ($1,$2,$3,$4)",
      [actor.userId, actor.userId, `${actor.role}@example.test`, actor.role],
    );
  }
  await join(owner);
  await join(other);
  await join(member);
  const initialRooms = await Promise.all([family(owner), family(member)]);
  assert.equal(initialRooms[0], initialRooms[1]);
  await leave();
  const room = await family(owner);
  const oldMessage = await send(owner, room, "Sebelum bergabung");
  await join(member);
  assert.deepEqual((await get(member, room)).messages, []);
  await assert.rejects(get(other, room), { status: 404 });
  await assert.rejects(send(member, room, "Balasan", oldMessage), {
    status: 409,
  });

  const first = await send(owner, room, "Lihat ini", oldMessage);
  assert.equal((await get(member, room)).messages[0].reply, null);
  const message = { id: randomUUID(), body: "Rp50.000", replyToId: first };
  await Promise.all([
    sendChatMessage(pool, member, room, message),
    sendChatMessage(pool, member, room, message),
  ]);
  const page = await get(owner, room, { limit: 1 });
  assert.equal(page.messages[0].reply.id, first);
  assert.equal(page.messages[0].reply.body, "Lihat ini");
  assert.equal(page.hasOlder, true);
  assert.equal(
    (await get(owner, room, { limit: 2, before: page.messages[0].sequence }))
      .messages.length,
    2,
  );
  await assert.rejects(deleteChatMessage(pool, owner, room, message.id), {
    status: 404,
  });
  await deleteChatMessage(pool, owner, room, first);
  assert.equal((await get(member, room)).messages[0].reply, null);

  const privateId = await openChat(pool, member, {
    kind: "private",
    id: randomUUID(),
  });
  assert.deepEqual((await history(member)).items, []);
  const firstMessage = { id: randomUUID(), body: "Rahasia Rp500.000" };
  const initialChat = { kind: "private", id: privateId, firstMessage };
  await Promise.all([
    openChat(pool, member, initialChat),
    openChat(pool, member, initialChat),
  ]);
  assert.equal((await history(member)).items.length, 1);
  assert.equal((await get(member, privateId)).messages.length, 1);
  await sendChatMessage(pool, member, privateId, {
    id: randomUUID(),
    body: "Balas pribadi",
    replyToId: firstMessage.id,
  });
  const privateAfterReply = await get(member, privateId);
  assert.equal(privateAfterReply.messages.length, 2);
  assert.equal(privateAfterReply.messages.at(-1).reply.id, firstMessage.id);
  assert.equal(
    privateAfterReply.messages.at(-1).reply.body,
    "Rahasia Rp500.000",
  );
  await assert.rejects(
    sendChatMessage(pool, member, privateId, {
      id: randomUUID(),
      body: "Balas pribadi tidak ada",
      replyToId: randomUUID(),
    }),
    { status: 409 },
  );
  await assert.rejects(
    sendChatMessage(pool, member, room, {
      id: message.id,
      body: message.body,
      replyToId: randomUUID(),
    }),
    { status: 409 },
  );
  assert.deepEqual(
    await listChatHistory(pool, member, { offset: 30, limit: 30 }),
    { privacyMasked: false, hasMore: false, items: [] },
  );
  assert.equal((await history(owner)).items.length, 0);
  await assert.rejects(get(owner, privateId), { status: 404 });
  await assert.rejects(readChatRevision(pool, owner, privateId), {
    status: 404,
  });
  await assert.rejects(deletePrivateChat(pool, owner, privateId), {
    status: 404,
  });
  await assert.rejects(deletePrivateChat(pool, owner, room), { status: 404 });
  await pool.query("UPDATE users SET privacy_masked=true WHERE id=$1", [
    member.userId,
  ]);
  assert.doesNotMatch(JSON.stringify(await get(member, room)), /50\.000/);
  assert.doesNotMatch(JSON.stringify(await history(member)), /Rahasia/);
  await assert.rejects(send(member, room, "Coba kirim"), { status: 409 });
  const blockedId = randomUUID();
  await assert.rejects(
    openChat(pool, member, { ...initialChat, id: blockedId }),
    { status: 409 },
  );
  await assert.rejects(get(member, blockedId), { status: 404 });
  await pool.query("UPDATE users SET privacy_masked=false WHERE id=$1", [
    member.userId,
  ]);
  await leave();
  await assert.rejects(
    listChatHistory(pool, member, { offset: 30, limit: 30 }),
    { status: 403 },
  );
  await assert.rejects(get(member, room), { status: 404 });
  await assert.rejects(send(member, room, "Keluar"), { status: 403 });
  await join(member);
  assert.deepEqual((await get(member, room)).messages, []);
  await assert.rejects(get(member, privateId), { status: 404 });
  const rooms = await Promise.all([
    family(owner),
    family(member),
    family(owner),
    family(member),
  ]);
  assert.deepEqual(rooms, [room, room, room, room]);
  await send(owner, room, "Sesudah bergabung kembali");
  assert.equal((await get(member, room)).messages.length, 1);

  const nextPrivate = await openChat(pool, owner, {
    kind: "private",
    id: randomUUID(),
  });
  await send(owner, nextPrivate, "Riwayat lama");
  await pool.query(
    "UPDATE chat_conversations SET last_activity_at=now()-interval '31 days'",
  );
  assert.equal((await history(owner)).items.length, 0);
  assert.deepEqual((await get(owner, room)).messages, []);
  await assert.rejects(deleteChatMessage(pool, owner, room, first), {
    status: 404,
  });
  await pool.query("SELECT expire_chat_history()");
  assert.equal((await pool.query("SELECT id FROM chat_messages")).rowCount, 0);
  assert.equal(await family(member), room);
  await send(owner, room, "Pesan baru");
  assert.equal((await get(member, room)).messages.length, 1);
});
