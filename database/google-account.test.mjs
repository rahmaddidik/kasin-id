import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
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
    return nextResolve(specifier, context);
  },
});
const { provisionGoogleAccount, readGoogleAccount } = await import(
  "../src/lib/googleAccount.ts"
);
const { isGoogleEmailAllowed, parseAllowedGoogleEmails } = await import(
  "../src/lib/googleAccess.ts"
);

test("Google login provisions one owner household and one draft", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`,
  );

  assert.ok(
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
    "Use a local PostgreSQL instance for this integration test.",
  );

  const connectionString = url.href;
  const schema = `test_auth_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString, connectionTimeoutMillis: 5_000 });
  const pool = new Pool({
    connectionString,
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

    const identity = {
      subject: "google-account-fixture",
      email: "family@example.test",
      fullname: "Keluarga Test",
    };
    const results = await Promise.all(
      Array.from({ length: 4 }, () => provisionGoogleAccount(pool, identity)),
    );
    const first = results[0];

    assert.ok(first.householdId);
    for (const result of results) assert.deepEqual(result, first);

    const [{ users, households, owners, drafts }] = (
      await pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS users,
          (SELECT COUNT(*)::int FROM households) AS households,
          (SELECT COUNT(*)::int FROM household_members WHERE role = 'owner') AS owners,
          (SELECT COUNT(*)::int FROM household_onboarding WHERE next_step = 'introduction') AS drafts
      `)
    ).rows;
    assert.deepEqual(
      { users, households, owners, drafts },
      { users: 1, households: 1, owners: 1, drafts: 1 },
    );

    const email = "updated@example.test";
    assert.deepEqual(
      await provisionGoogleAccount(pool, { ...identity, email }),
      first,
    );
    assert.deepEqual(await readGoogleAccount(pool, first.userId), {
      email,
      fullname: identity.fullname,
      household_name: "Keuangan Keluarga",
    });

    await pool.query(
      "ALTER TABLE household_onboarding ADD CHECK (false) NOT VALID",
    );
    await assert.rejects(
      provisionGoogleAccount(pool, {
        ...identity,
        subject: "rollback-fixture",
      }),
    );
    const { rows } = await pool.query(
      "SELECT id FROM users WHERE google_subject = 'rollback-fixture'",
    );
    assert.deepEqual(rows, []);
    const householdCount = (
      await pool.query("SELECT count(*)::int AS count FROM households")
    ).rows[0].count;
    assert.equal(householdCount, 1);

    assert.equal(parseAllowedGoogleEmails("").size, 0);
    assert.equal(
      await isGoogleEmailAllowed(
        pool,
        { subject: "new-user", email: "random@example.test" },
        { rawAllowlist: "" },
      ),
      true,
    );
    assert.equal(
      await isGoogleEmailAllowed(
        pool,
        { subject: "new-user", email: "random@example.test" },
        { rawAllowlist: "allowed@example.test" },
      ),
      false,
    );
    assert.equal(
      await isGoogleEmailAllowed(
        pool,
        { subject: "new-user", email: "Allowed@example.test" },
        { rawAllowlist: "allowed@example.test" },
      ),
      true,
    );
    assert.equal(
      await isGoogleEmailAllowed(
        pool,
        { subject: "new-user", email: "invited@example.test" },
        { rawAllowlist: "allowed@example.test", hasValidInvitation: true },
      ),
      true,
    );
    assert.equal(
      await isGoogleEmailAllowed(
        pool,
        { subject: identity.subject, email },
        { rawAllowlist: "allowed@example.test" },
      ),
      true,
    );
  } finally {
    await pool.end();
    try {
      if (schemaCreated) await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
    } finally {
      await admin.end();
    }
  }
});
