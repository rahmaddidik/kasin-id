import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "@/lib/db";
import { deliverPendingInvitationsWithResend } from "@/lib/invitationResend";

export const maxDuration = 60;

const isValidBearerToken = (header: string | null, secret: string) => {
  if (!header?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7).trim());
  const expected = Buffer.from(secret);
  return (
    supplied.length === expected.length && timingSafeEqual(supplied, expected)
  );
};

export async function POST(request: Request) {
  const cronSecret =
    process.env.INVITATION_CRON_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return Response.json(
      { message: "Cron pengiriman undangan belum dikonfigurasi." },
      { status: 503 },
    );
  }
  if (!isValidBearerToken(request.headers.get("authorization"), cronSecret)) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const result = await deliverPendingInvitationsWithResend(getDatabase());
  if (result.skipped) {
    return Response.json(
      { message: "Pengiriman email undangan belum dikonfigurasi." },
      { status: 503 },
    );
  }
  return Response.json({
    sent: result.sent,
    rejected: result.rejected,
    uncertain: result.uncertain,
  });
}
