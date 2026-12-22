import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { signInvitationLink } from "@/lib/invitationLinks";

interface DeliveryClaim {
  id: string;
  recipient_email: string;
  link_version: number;
  delivery_attempt: number;
  delivery_claim_id: string;
  delivery_attempt_started_at: Date;
  first_claim: boolean;
  expires_at: Date;
}

export type InvitationDeliveryResult = "sent" | "rejected" | "uncertain";

export interface InvitationEmail {
  to: string;
  link: string;
  idempotencyKey: string;
}

export async function deliverPendingInvitations(
  pool: Pool,
  options: {
    appUrl: string;
    secret: string;
    send: (email: InvitationEmail) => Promise<InvitationDeliveryResult>;
    limit?: number;
  },
) {
  const claimId = randomUUID();
  const { rows: claims } = await pool.query<DeliveryClaim>(
    `WITH due AS (
       SELECT id,delivery_attempt_started_at IS NULL AS first_claim FROM household_invitations
       WHERE delivery_status='pending' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now()
         AND next_delivery_at<=now() AND (delivery_claim_expires_at IS NULL OR delivery_claim_expires_at<=now())
         AND (delivery_attempt_started_at IS NULL OR delivery_attempt_started_at>now()-interval '23 hours')
       ORDER BY next_delivery_at,id LIMIT $2 FOR UPDATE SKIP LOCKED
     )
     UPDATE household_invitations i SET delivery_claim_id=$1,delivery_claim_expires_at=now()+interval '5 minutes',
       delivery_attempt_started_at=COALESCE(i.delivery_attempt_started_at,now()),updated_at=now()
     FROM due WHERE i.id=due.id RETURNING i.id,i.recipient_email,i.link_version,i.delivery_attempt,i.delivery_claim_id,
       i.delivery_attempt_started_at,i.expires_at,due.first_claim`,
    [claimId, options.limit ?? 10],
  );

  const outcomes = { sent: 0, rejected: 0, uncertain: 0 };
  for (const claim of claims) {
    const active = await pool.query(
      "SELECT 1 FROM household_invitations WHERE id=$1 AND delivery_claim_id=$2 AND link_version=$3 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now()",
      [claim.id, claim.delivery_claim_id, claim.link_version],
    );
    if (!active.rowCount) continue;
    const url = new URL("/invite", options.appUrl);
    url.searchParams.set(
      "token",
      signInvitationLink(
        { id: claim.id, version: claim.link_version },
        options.secret,
      ),
    );
    const email = {
      to: claim.recipient_email,
      link: url.toString(),
      idempotencyKey: `invitation/${claim.id}/${claim.link_version}/${claim.delivery_attempt}`,
    };
    const attemptResult = await options
      .send(email)
      .catch(() => "uncertain" as const);
    const result =
      attemptResult === "rejected" && !claim.first_claim
        ? "uncertain"
        : attemptResult;
    const updated = await pool.query(
      `UPDATE household_invitations SET
         delivery_status=CASE $4 WHEN 'sent' THEN 'sent'::invitation_delivery_status WHEN 'rejected' THEN 'failed'::invitation_delivery_status ELSE 'pending'::invitation_delivery_status END,
         sent_at=CASE WHEN $4='sent' THEN now() ELSE NULL END,
         next_delivery_at=CASE WHEN $4='uncertain' THEN LEAST(now()+interval '15 minutes',expires_at) ELSE NULL END,
         delivery_claim_id=NULL,delivery_claim_expires_at=NULL,updated_at=now()
       WHERE id=$1 AND delivery_claim_id=$2 AND link_version=$3 AND accepted_at IS NULL AND revoked_at IS NULL`,
      [claim.id, claim.delivery_claim_id, claim.link_version, result],
    );
    if (updated.rowCount) outcomes[result]++;
  }
  return outcomes;
}
