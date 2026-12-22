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

const { provisionGoogleAccount, listHouseholdMemberships, selectHousehold } =
  await import("../src/lib/googleAccount.ts");
const {
  queueHouseholdInvitation,
  listHouseholdInvitations,
  readInvitation,
  revokeHouseholdInvitation,
} = await import("../src/lib/invitationsLedger.ts");
const { deliverPendingInvitations } = await import(
  "../src/lib/invitationDelivery.ts"
);
const { sendInvitationWithResend } = await import(
  "../src/lib/invitationResend.ts"
);
const { signInvitationLink, verifyInvitationLink } = await import(
  "../src/lib/invitationLinks.ts"
);

test("Invitation delivery retries are idempotent and verified Google acceptance isolates memberships", async () => {
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgresql://rumta:rumta_local@127.0.0.1:5432/rumta",
  );
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  const schema = `test_invites_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString: url.href });
  const pool = new Pool({
    connectionString: url.href,
    options: `-c search_path=${schema},public`,
  });
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    for (const file of [
      "0001_initial_schema.sql",
      "0007_invitation_delivery_started_at.sql",
    ])
      await pool.query(await readFile(`database/migrations/${file}`, "utf8"));
    const owner = await provisionGoogleAccount(pool, {
      subject: "owner",
      email: "owner@example.test",
      fullname: "Owner",
    });
    const existing = await provisionGoogleAccount(pool, {
      subject: "existing",
      email: "existing@example.test",
      fullname: "Existing",
    });
    await assert.rejects(
      queueHouseholdInvitation(
        pool,
        owner.householdId,
        existing.userId,
        "new@example.test",
      ),
      { status: 403 },
    );
    await queueHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      "new@example.test",
    );
    const sent = [];
    const options = {
      appUrl: "https://example.test",
      secret: "unit-test-secret",
      send: async (email) => {
        sent.push(email);
        return sent.length === 1 ? "uncertain" : "sent";
      },
    };
    await Promise.all([
      deliverPendingInvitations(pool, options),
      deliverPendingInvitations(pool, options),
    ]);
    assert.equal(sent.length, 1);
    await pool.query(
      "UPDATE household_invitations SET next_delivery_at=now() WHERE household_id=$1",
      [owner.householdId],
    );
    await deliverPendingInvitations(pool, options);
    assert.deepEqual(sent[0], sent[1]);
    const items = await listHouseholdInvitations(
      pool,
      owner.householdId,
      owner.userId,
    );
    assert.equal(items[0].deliveryStatus, "sent");
    const token = new URL(sent[0].link).searchParams.get("token");
    const link = verifyInvitationLink(token, options.secret);
    assert.throws(() => verifyInvitationLink(`${token}x`, options.secret), {
      status: 400,
    });
    await assert.rejects(
      provisionGoogleAccount(
        pool,
        { subject: "wrong", email: "wrong@example.test", fullname: "Wrong" },
        link,
      ),
      { status: 403 },
    );
    const member = await provisionGoogleAccount(
      pool,
      { subject: "member", email: "new@example.test", fullname: "Member" },
      link,
    );
    assert.equal(member.householdId, owner.householdId);
    assert.deepEqual(
      await provisionGoogleAccount(
        pool,
        { subject: "member", email: "new@example.test", fullname: "Member" },
        link,
      ),
      member,
    );
    assert.equal(
      (await pool.query("SELECT count(*)::int AS count FROM households"))
        .rows[0].count,
      2,
    );
    assert.equal(
      (
        await pool.query(
          "SELECT role FROM household_members WHERE household_id=$1 AND user_id=$2",
          [owner.householdId, member.userId],
        )
      ).rows[0].role,
      "member",
    );
    await queueHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      "existing@example.test",
    );
    const existingInvite = (
      await listHouseholdInvitations(pool, owner.householdId, owner.userId)
    ).find((item) => item.email === "existing@example.test");
    const existingLink = verifyInvitationLink(
      signInvitationLink({ id: existingInvite.id, version: 1 }, options.secret),
      options.secret,
    );
    assert.equal(
      (
        await provisionGoogleAccount(
          pool,
          {
            subject: "existing",
            email: "existing@example.test",
            fullname: "Existing",
          },
          existingLink,
        )
      ).householdId,
      owner.householdId,
    );
    assert.equal(
      (
        await provisionGoogleAccount(pool, {
          subject: "existing",
          email: "existing@example.test",
          fullname: "Existing",
        })
      ).householdId,
      owner.householdId,
    );
    assert.deepEqual(
      await provisionGoogleAccount(pool, {
        subject: "member",
        email: "new@example.test",
        fullname: "Member",
      }),
      member,
    );
    const switched = await Promise.all([
      selectHousehold(pool, member.userId, "own"),
      selectHousehold(pool, member.userId, "own"),
    ]);
    assert.equal(switched[0], switched[1]);
    assert.notEqual(switched[0], owner.householdId);
    assert.equal(
      await selectHousehold(pool, member.userId, owner.householdId),
      owner.householdId,
    );
    await assert.rejects(
      selectHousehold(pool, member.userId, existing.householdId),
      { status: 403 },
    );
    const memberships = await listHouseholdMemberships(pool, member.userId);
    assert.equal(memberships.length, 2);
    assert.equal(
      memberships.find((item) => item.isDefault).id,
      owner.householdId,
    );
    assert.equal(
      memberships.find((item) => item.role === "owner").id,
      switched[0],
    );
    assert.equal(
      await selectHousehold(pool, existing.userId, "own"),
      existing.householdId,
    );
    assert.equal(
      (
        await provisionGoogleAccount(pool, {
          subject: "existing",
          email: "existing@example.test",
          fullname: "Existing",
        })
      ).householdId,
      owner.householdId,
    );
    await pool.query("UPDATE users SET default_household_id=$2 WHERE id=$1", [
      existing.userId,
      existing.householdId,
    ]);
    await pool.query(
      await readFile(
        "database/migrations/0011_member_default_household.sql",
        "utf8",
      ),
    );
    assert.equal(
      (
        await provisionGoogleAccount(pool, {
          subject: "existing",
          email: "existing@example.test",
          fullname: "Existing",
        })
      ).householdId,
      owner.householdId,
    );
    await queueHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      "expired@example.test",
    );
    const expired = (
      await listHouseholdInvitations(pool, owner.householdId, owner.userId)
    ).find((item) => item.email === "expired@example.test");
    await pool.query(
      "UPDATE household_invitations SET expires_at=now()-interval '1 second' WHERE id=$1",
      [expired.id],
    );
    await assert.rejects(readInvitation(pool, { id: expired.id, version: 1 }), {
      status: 410,
    });
    await queueHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      "expired@example.test",
    );
    await assert.rejects(readInvitation(pool, { id: expired.id, version: 1 }), {
      status: 410,
    });
    assert.equal(
      (await readInvitation(pool, { id: expired.id, version: 2 }))
        .recipient_email,
      "expired@example.test",
    );

    const linkOptions = {
      appUrl: options.appUrl,
      secret: options.secret,
    };
    const withUrls = await listHouseholdInvitations(
      pool,
      owner.householdId,
      owner.userId,
      linkOptions,
    );
    const activeUrlInvite = withUrls.find(
      (item) => item.email === "expired@example.test",
    );
    const acceptedUrlInvite = withUrls.find(
      (item) => item.email === "new@example.test",
    );
    assert.ok(activeUrlInvite?.inviteUrl?.includes("/invite?token="));
    assert.equal(acceptedUrlInvite?.inviteUrl, null);

    await assert.rejects(
      revokeHouseholdInvitation(
        pool,
        owner.householdId,
        existing.userId,
        activeUrlInvite.id,
        linkOptions,
      ),
      { status: 403 },
    );
    const afterRevoke = await revokeHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      activeUrlInvite.id,
      linkOptions,
    );
    const revokedRow = afterRevoke.find(
      (item) => item.id === activeUrlInvite.id,
    );
    assert.ok(revokedRow?.revokedAt);
    assert.equal(revokedRow?.inviteUrl, null);
    await assert.rejects(
      readInvitation(pool, { id: activeUrlInvite.id, version: 2 }),
      { status: 410 },
    );
    await assert.rejects(
      revokeHouseholdInvitation(
        pool,
        owner.householdId,
        owner.userId,
        acceptedUrlInvite.id,
        linkOptions,
      ),
      { status: 404 },
    );
    const afterRequeue = await queueHouseholdInvitation(
      pool,
      owner.householdId,
      owner.userId,
      "expired@example.test",
      linkOptions,
    );
    const requeuedRow = afterRequeue.find(
      (item) => item.id === activeUrlInvite.id,
    );
    assert.equal(requeuedRow?.revokedAt, null);
    assert.ok(requeuedRow?.inviteUrl);
    assert.equal(
      (await readInvitation(pool, { id: activeUrlInvite.id, version: 3 }))
        .recipient_email,
      "expired@example.test",
    );

    const capturedHeaders = [];
    const mockFetch = (status) => async (_url, init) => {
      capturedHeaders.push(init?.headers ?? {});
      return new Response(null, { status });
    };
    const emailPayload = {
      to: "new@example.test",
      link: "https://example.test/invite?token=abc",
      idempotencyKey: "invitation/1/1/1",
    };
    assert.equal(
      await sendInvitationWithResend(
        { apiKey: "re_test_key", fromEmail: "Kasin.ID <noreply@example.test>" },
        emailPayload,
        mockFetch(200),
      ),
      "sent",
    );
    assert.equal(capturedHeaders[0].Authorization, "Bearer re_test_key");
    assert.equal(capturedHeaders[0]["Idempotency-Key"], "invitation/1/1/1");
    assert.equal(
      await sendInvitationWithResend(
        { apiKey: "re_test_key", fromEmail: "Kasin.ID <noreply@example.test>" },
        emailPayload,
        mockFetch(422),
      ),
      "rejected",
    );
    assert.equal(
      await sendInvitationWithResend(
        { apiKey: "re_test_key", fromEmail: "Kasin.ID <noreply@example.test>" },
        emailPayload,
        mockFetch(500),
      ),
      "uncertain",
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
