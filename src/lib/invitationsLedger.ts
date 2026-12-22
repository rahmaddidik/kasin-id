import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { type InvitationLink, signInvitationLink } from "@/lib/invitationLinks";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";

export interface InvitationLinkOptions {
  appUrl: string;
  secret: string;
}

interface InvitationListRow {
  id: string;
  email: string;
  deliveryStatus: "pending" | "sent" | "failed";
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  linkVersion: number;
}

interface InvitationRow {
  id: string;
  household_id: string;
  recipient_email: string;
  link_version: number;
  delivery_status: "pending" | "sent" | "failed";
  expires_at: Date;
  revoked_at: Date | null;
  accepted_by_user_id: string | null;
}

export async function readInvitation(
  client: Pool | PoolClient,
  link: InvitationLink,
  now = new Date(),
  lock = false,
) {
  const {
    rows: [invitation],
  } = await client.query<InvitationRow>(
    `SELECT id,household_id,recipient_email,link_version,delivery_status,expires_at,revoked_at,accepted_by_user_id
     FROM household_invitations WHERE id=$1 AND link_version=$2 ${lock ? "FOR UPDATE" : ""}`,
    [link.id, link.version],
  );
  if (!invitation || invitation.revoked_at || invitation.expires_at <= now)
    throw new LedgerError(
      410,
      "Undangan tidak tersedia atau sudah kedaluwarsa.",
    );
  return invitation;
}

export async function acceptInvitation(
  client: PoolClient,
  link: InvitationLink,
  userId: string,
  verifiedEmail: string,
  now = new Date(),
) {
  const invitation = await readInvitation(client, link, now, true);
  if (
    invitation.recipient_email.toLowerCase() !== verifiedEmail.toLowerCase() ||
    (invitation.accepted_by_user_id &&
      invitation.accepted_by_user_id !== userId)
  ) {
    throw new LedgerError(
      403,
      "Gunakan akun Google dengan email penerima undangan.",
    );
  }
  if (invitation.accepted_by_user_id) {
    const membership = await client.query(
      "SELECT 1 FROM household_members WHERE household_id=$1 AND user_id=$2",
      [invitation.household_id, userId],
    );
    if (!membership.rowCount)
      throw new LedgerError(403, "Keanggotaan undangan sudah tidak aktif.");
    await client.query("UPDATE users SET default_household_id=$2 WHERE id=$1", [
      userId,
      invitation.household_id,
    ]);
    return invitation.household_id;
  }
  await client.query(
    `INSERT INTO household_members (id,household_id,user_id,role) VALUES ($1,$2,$3,'member')
     ON CONFLICT (household_id,user_id) DO NOTHING`,
    [randomUUID(), invitation.household_id, userId],
  );
  await client.query(
    `UPDATE household_invitations SET accepted_at=COALESCE(accepted_at,$3),accepted_by_user_id=$2,
       delivery_claim_id=NULL,delivery_claim_expires_at=NULL,updated_at=now()
     WHERE id=$1`,
    [invitation.id, userId, now],
  );
  await client.query(
    `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
     SELECT md5(m.user_id::text || ':invite:' || $1::uuid::text || ':' || $2::uuid::text)::uuid,
       m.household_id,m.user_id,'system','MB','Anggota keluarga bergabung',
       u.fullname || ' menerima undangan.','/account/invitations',$3
     FROM household_members m JOIN users u ON u.id=$2
     WHERE m.household_id=$4 AND m.role='owner' AND m.user_id<>$2
     ON CONFLICT (id) DO NOTHING`,
    [invitation.id, userId, now, invitation.household_id],
  );
  await client.query("UPDATE users SET default_household_id=$2 WHERE id=$1", [
    userId,
    invitation.household_id,
  ]);
  return invitation.household_id;
}

export async function listHouseholdInvitations(
  pool: Pool,
  householdId: string,
  userId: string,
  linkOptions?: InvitationLinkOptions,
) {
  const { rows } = await pool.query<InvitationListRow>(
    `SELECT i.id,i.recipient_email AS email,i.delivery_status AS "deliveryStatus",i.expires_at AS "expiresAt",
       i.accepted_at AS "acceptedAt",i.revoked_at AS "revokedAt",i.link_version AS "linkVersion"
     FROM household_invitations i JOIN household_members m ON m.household_id=i.household_id
     WHERE i.household_id=$1 AND m.user_id=$2 AND m.role='owner' ORDER BY i.created_at DESC`,
    [householdId, userId],
  );
  const now = new Date();
  return rows.map(({ linkVersion, ...row }) => {
    let inviteUrl: string | null = null;
    if (
      linkOptions &&
      !row.acceptedAt &&
      !row.revokedAt &&
      new Date(row.expiresAt) > now
    ) {
      const url = new URL("/invite", linkOptions.appUrl);
      url.searchParams.set(
        "token",
        signInvitationLink(
          { id: row.id, version: linkVersion },
          linkOptions.secret,
        ),
      );
      inviteUrl = url.toString();
    }
    return { ...row, inviteUrl };
  });
}

export async function queueHouseholdInvitation(
  pool: Pool,
  householdId: string,
  userId: string,
  email: string,
  linkOptions?: InvitationLinkOptions,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rowCount } = await client.query(
      "SELECT 1 FROM household_members WHERE household_id=$1 AND user_id=$2 AND role='owner' FOR UPDATE",
      [householdId, userId],
    );
    if (!rowCount)
      throw new LedgerError(
        403,
        "Hanya pemilik buku kas yang dapat mengundang anggota.",
      );
    const existing = await client.query(
      "SELECT 1 FROM household_members m JOIN users u ON u.id=m.user_id WHERE m.household_id=$1 AND lower(u.email)=$2",
      [householdId, email],
    );
    if (existing.rowCount)
      throw new LedgerError(409, "Email ini sudah menjadi anggota buku kas.");
    const {
      rows: [invitation],
    } = await client.query(
      `INSERT INTO household_invitations (id,household_id,invited_by_user_id,recipient_email,expires_at)
       VALUES ($1,$2,$3,$4,now()+interval '7 days')
       ON CONFLICT (household_id,recipient_email) DO UPDATE SET
         delivery_status='pending',link_version=household_invitations.link_version+1,delivery_attempt=1,delivery_attempt_started_at=NULL,
         next_delivery_at=now(),delivery_claim_id=NULL,delivery_claim_expires_at=NULL,
         expires_at=now()+interval '7 days',sent_at=NULL,accepted_at=NULL,accepted_by_user_id=NULL,revoked_at=NULL,updated_at=now()
       WHERE household_invitations.revoked_at IS NOT NULL OR household_invitations.expires_at <= now()
       RETURNING id`,
      [randomUUID(), householdId, userId, email],
    );
    if (!invitation) {
      await client.query(
        `UPDATE household_invitations SET delivery_status='pending',next_delivery_at=now(),delivery_claim_id=NULL,delivery_claim_expires_at=NULL,
         delivery_attempt=delivery_attempt+1,delivery_attempt_started_at=NULL,updated_at=now()
         WHERE household_id=$1 AND recipient_email=$2 AND delivery_status='failed' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now()`,
        [householdId, email],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  return listHouseholdInvitations(pool, householdId, userId, linkOptions);
}

export async function revokeHouseholdInvitation(
  pool: Pool,
  householdId: string,
  userId: string,
  invitationId: string,
  linkOptions?: InvitationLinkOptions,
) {
  if (!isValidUuid(invitationId))
    throw new LedgerError(404, "Undangan tidak ditemukan.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rowCount: isOwner } = await client.query(
      "SELECT 1 FROM household_members WHERE household_id=$1 AND user_id=$2 AND role='owner' FOR UPDATE",
      [householdId, userId],
    );
    if (!isOwner)
      throw new LedgerError(
        403,
        "Hanya pemilik buku kas yang dapat mencabut undangan.",
      );
    const { rowCount } = await client.query(
      `UPDATE household_invitations SET revoked_at=now(),delivery_claim_id=NULL,delivery_claim_expires_at=NULL,updated_at=now()
       WHERE id=$1 AND household_id=$2 AND accepted_at IS NULL AND revoked_at IS NULL`,
      [invitationId, householdId],
    );
    if (!rowCount)
      throw new LedgerError(
        404,
        "Undangan tidak ditemukan atau sudah diproses.",
      );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  return listHouseholdInvitations(pool, householdId, userId, linkOptions);
}
