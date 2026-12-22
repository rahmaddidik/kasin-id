import { env } from "@/constants/env";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { revokeHouseholdInvitation } from "@/lib/invitationsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const { id } = await context.params;
  const linkOptions = {
    appUrl: process.env.NEXTAUTH_URL?.trim() || new URL(request.url).origin,
    secret: env.authSecret,
  };
  try {
    return Response.json(
      await revokeHouseholdInvitation(
        getDatabase(),
        resolved.entry.householdId,
        resolved.entry.userId,
        id,
        linkOptions,
      ),
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal mencabut undangan.");
  }
}
