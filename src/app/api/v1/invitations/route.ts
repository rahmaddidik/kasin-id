import { env } from "@/constants/env";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { deliverPendingInvitationsWithResend } from "@/lib/invitationResend";
import {
  listHouseholdInvitations,
  queueHouseholdInvitation,
} from "@/lib/invitationsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { invitationFormSchema } from "@/schemas/invitation.schema";

const resolveLinkOptions = (request: Request) => ({
  appUrl: process.env.NEXTAUTH_URL?.trim() || new URL(request.url).origin,
  secret: env.authSecret,
});

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  if (resolved.entry.role !== "owner")
    return Response.json({ message: "Akses ditolak." }, { status: 403 });
  return Response.json(
    await listHouseholdInvitations(
      getDatabase(),
      resolved.entry.householdId,
      resolved.entry.userId,
      resolveLinkOptions(request),
    ),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = invitationFormSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json({ message: "Email tidak valid." }, { status: 400 });
  const linkOptions = resolveLinkOptions(request);
  const pool = getDatabase();
  try {
    await queueHouseholdInvitation(
      pool,
      resolved.entry.householdId,
      resolved.entry.userId,
      parsed.data.email,
      linkOptions,
    );
    await deliverPendingInvitationsWithResend(pool).catch(() => undefined);
    return Response.json(
      await listHouseholdInvitations(
        pool,
        resolved.entry.householdId,
        resolved.entry.userId,
        linkOptions,
      ),
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal membuat undangan.");
  }
}
