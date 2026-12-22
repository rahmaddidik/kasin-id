import { createHmac, timingSafeEqual } from "node:crypto";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";

export interface InvitationLink {
  id: string;
  version: number;
}

export function signInvitationLink(link: InvitationLink, secret: string) {
  if (!secret.trim()) {
    throw new LedgerError(500, "Konfigurasi keamanan belum lengkap.");
  }
  const payload = `${link.id}.${link.version}`;
  const signature = createHmac("sha256", secret)
    .update(`invitation:${payload}`)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyInvitationLink(
  token: string,
  secret: string,
): InvitationLink {
  const [id, version, signature, extra] = token.split(".");
  const numericVersion = Number(version);
  if (
    !id ||
    !isValidUuid(id) ||
    !Number.isSafeInteger(numericVersion) ||
    numericVersion < 1 ||
    !signature ||
    extra !== undefined
  ) {
    throw new LedgerError(400, "Tautan undangan tidak valid.");
  }
  const expected = signInvitationLink({ id, version: numericVersion }, secret);
  const supplied = Buffer.from(token);
  const canonical = Buffer.from(expected);
  if (
    supplied.length !== canonical.length ||
    !timingSafeEqual(supplied, canonical)
  ) {
    throw new LedgerError(400, "Tautan undangan tidak valid.");
  }
  return { id, version: numericVersion };
}
