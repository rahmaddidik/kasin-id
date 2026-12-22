import type { Pool } from "pg";

export function parseAllowedGoogleEmails(
  raw = process.env.ALLOWED_GOOGLE_EMAILS,
): Set<string> {
  if (!raw?.trim()) return new Set();
  return new Set(
    raw
      .split(/[\n,]/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function isGoogleEmailAllowed(
  pool: Pool,
  identity: { subject: string; email: string },
  options?: { hasValidInvitation?: boolean; rawAllowlist?: string },
): Promise<boolean> {
  const allowlist = parseAllowedGoogleEmails(options?.rawAllowlist);
  if (allowlist.size === 0) return true;
  if (options?.hasValidInvitation) return true;

  const normalizedEmail = identity.email.trim().toLowerCase();
  if (allowlist.has(normalizedEmail)) return true;

  const existing = await pool.query(
    `SELECT 1
     FROM users u
     JOIN household_members m ON m.user_id = u.id
     WHERE u.google_subject = $1 OR LOWER(u.email) = $2
     LIMIT 1`,
    [identity.subject, normalizedEmail],
  );
  return (existing.rowCount ?? 0) > 0;
}
