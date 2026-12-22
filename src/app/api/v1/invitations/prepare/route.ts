import { cookies } from "next/headers";
import { z } from "zod";
import { INVITATION_COOKIE } from "@/constants/auth";
import { env } from "@/constants/env";
import { getDatabase } from "@/lib/db";
import { verifyInvitationLink } from "@/lib/invitationLinks";
import { readInvitation } from "@/lib/invitationsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";

export async function POST(request: Request) {
  const parsed = z
    .object({ token: z.string().max(180) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { message: "Tautan undangan tidak valid." },
      { status: 400 },
    );
  try {
    const link = verifyInvitationLink(parsed.data.token, env.authSecret);
    await readInvitation(getDatabase(), link);
    (await cookies()).set(INVITATION_COOKIE, parsed.data.token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    return Response.json({ ready: true });
  } catch (error) {
    return handleLedgerError(error, "Undangan belum bisa dibuka.");
  }
}
