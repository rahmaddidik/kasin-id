import type { Pool } from "pg";
import {
  deliverPendingInvitations,
  type InvitationDeliveryResult,
  type InvitationEmail,
} from "@/lib/invitationDelivery";

export interface InvitationDeliveryConfig {
  apiKey: string;
  fromEmail: string;
  appUrl: string;
  secret: string;
}

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function readInvitationDeliveryConfig(
  source: NodeJS.ProcessEnv = process.env,
): InvitationDeliveryConfig | null {
  const apiKey = source.RESEND_API_KEY?.trim();
  const fromEmail = source.INVITATION_FROM_EMAIL?.trim();
  const appUrl = source.NEXTAUTH_URL?.trim();
  const secret = source.NEXTAUTH_SECRET?.trim() || source.AUTH_SECRET?.trim();
  if (
    !apiKey ||
    !fromEmail ||
    !appUrl ||
    !secret ||
    secret === "replace-with-a-generated-secret"
  ) {
    return null;
  }
  return { apiKey, fromEmail, appUrl, secret };
}

export async function sendInvitationWithResend(
  config: Pick<InvitationDeliveryConfig, "apiKey" | "fromEmail">,
  email: InvitationEmail,
  fetchImpl: typeof fetch = fetch,
): Promise<InvitationDeliveryResult> {
  const safeLink = escapeHtml(email.link);
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": email.idempotencyKey,
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [email.to],
      subject: "Undangan buku kas keluarga Kasin.ID",
      text: `Kamu diundang bergabung dengan buku kas keluarga di Kasin.ID. Buka tautan ini dan masuk menggunakan akun Google penerima undangan: ${email.link}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111827"><h2 style="margin:0 0 12px">Undangan buku kas keluarga</h2><p style="margin:0 0 20px;line-height:1.5;color:#4B5563">Kamu diundang bergabung ke buku kas keluarga di Kasin.ID. Klik tombol di bawah lalu masuk dengan akun Google penerima undangan.</p><p style="margin:0 0 24px"><a href="${safeLink}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#C83E76;color:#FFFFFF;text-decoration:none;font-weight:600">Terima Undangan</a></p><p style="margin:0;font-size:12px;color:#6B7280;word-break:break-all">Jika tombol tidak berfungsi, salin tautan ini: ${safeLink}</p></div>`,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (response.ok) return "sent";
  if ([400, 401, 403, 404, 422].includes(response.status)) {
    console.error(
      `Resend rejected invitation email with status ${response.status}`,
    );
    return "rejected";
  }
  return "uncertain";
}

export async function deliverPendingInvitationsWithResend(
  pool: Pool,
  options?: {
    limit?: number;
    env?: NodeJS.ProcessEnv;
    fetchImpl?: typeof fetch;
  },
) {
  const config = readInvitationDeliveryConfig(options?.env);
  if (!config) {
    return { skipped: true as const, sent: 0, rejected: 0, uncertain: 0 };
  }
  const outcomes = await deliverPendingInvitations(pool, {
    appUrl: config.appUrl,
    secret: config.secret,
    limit: options?.limit,
    send: (email) =>
      sendInvitationWithResend(config, email, options?.fetchImpl),
  });
  return { skipped: false as const, ...outcomes };
}
