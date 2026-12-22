import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import type { InvitationLink } from "@/lib/invitationLinks";
import { acceptInvitation } from "@/lib/invitationsLedger";
import { LedgerError } from "@/lib/ledgerErrors";
import type { HouseholdMembership } from "@/types/workspace";

interface GoogleIdentity {
  subject: string;
  email: string;
  fullname: string;
}

interface AccountRow {
  id: string;
  default_household_id: string | null;
}

export async function provisionGoogleAccount(
  pool: Pool,
  identity: GoogleIdentity,
  invitation?: InvitationLink,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const {
      rows: [created],
    } = await client.query<AccountRow>(
      `
        INSERT INTO users (id, google_subject, email, fullname)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (google_subject) DO NOTHING
        RETURNING id, default_household_id
      `,
      [randomUUID(), identity.subject, identity.email, identity.fullname],
    );

    if (!created) {
      const {
        rows: [existing],
      } = await client.query<AccountRow>(
        `
          UPDATE users
          SET email = $2, fullname = $3, updated_at = now()
          WHERE google_subject = $1
          RETURNING id, default_household_id
        `,
        [identity.subject, identity.email, identity.fullname],
      );

      if (!existing) throw new Error("Could not resolve the Google account");

      const householdId = invitation
        ? await acceptInvitation(
            client,
            invitation,
            existing.id,
            identity.email,
          )
        : existing.default_household_id;
      await client.query("COMMIT");
      return {
        userId: existing.id,
        householdId,
      };
    }

    if (invitation) {
      const householdId = await acceptInvitation(
        client,
        invitation,
        created.id,
        identity.email,
      );
      await client.query("COMMIT");
      return { userId: created.id, householdId };
    }
    const householdId = await createOwnerHousehold(client, created.id);
    await client.query(
      "UPDATE users SET default_household_id = $2 WHERE id = $1",
      [created.id, householdId],
    );

    await client.query("COMMIT");
    return { userId: created.id, householdId };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function readGoogleAccount(pool: Pool, userId: string) {
  const {
    rows: [account],
  } = await pool.query<{
    email: string;
    fullname: string;
    household_name: string | null;
  }>(
    `
      SELECT users.email, users.fullname, households.name AS household_name
      FROM users
      LEFT JOIN household_members
        ON household_members.user_id = users.id
        AND household_members.household_id = users.default_household_id
      LEFT JOIN households ON households.id = household_members.household_id
      WHERE users.id = $1
    `,
    [userId],
  );

  return account;
}

async function createOwnerHousehold(client: PoolClient, userId: string) {
  const householdId = randomUUID();
  await client.query("INSERT INTO households (id, name) VALUES ($1, $2)", [
    householdId,
    "Keuangan Keluarga",
  ]);
  await client.query(
    "INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, 'owner')",
    [randomUUID(), householdId, userId],
  );
  await client.query(
    "INSERT INTO household_onboarding (household_id) VALUES ($1)",
    [householdId],
  );
  return householdId;
}

export async function listHouseholdMemberships(pool: Pool, userId: string) {
  const { rows } = await pool.query<HouseholdMembership>(
    `SELECT h.id, h.name, m.role, o.completed_at IS NOT NULL AS completed,
       COALESCE(u.default_household_id = h.id, false) AS "isDefault"
     FROM household_members m JOIN households h ON h.id=m.household_id
     JOIN users u ON u.id=m.user_id
     LEFT JOIN household_onboarding o ON o.household_id=h.id
     WHERE m.user_id=$1 ORDER BY "isDefault" DESC,m.joined_at,h.id`,
    [userId],
  );
  return rows;
}

export async function selectHousehold(
  pool: Pool,
  userId: string,
  selection: string,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const user = await client.query(
      "SELECT 1 FROM users WHERE id=$1 FOR UPDATE",
      [userId],
    );
    if (!user.rowCount) throw new LedgerError(403, "Akun tidak tersedia.");
    let householdId: string;
    if (selection === "own") {
      const {
        rows: [owner],
      } = await client.query<{ household_id: string }>(
        "SELECT household_id FROM household_members WHERE user_id=$1 AND role='owner' ORDER BY joined_at,household_id LIMIT 1",
        [userId],
      );
      householdId =
        owner?.household_id ?? (await createOwnerHousehold(client, userId));
    } else {
      const membership = await client.query(
        "SELECT 1 FROM household_members WHERE user_id=$1 AND household_id=$2",
        [userId, selection],
      );
      if (!membership.rowCount)
        throw new LedgerError(403, "Buku kas tidak tersedia.");
      householdId = selection;
    }
    await client.query("COMMIT");
    return householdId;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
