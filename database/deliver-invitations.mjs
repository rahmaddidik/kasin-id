import { registerHooks } from "node:module";
import { Pool } from "pg";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(
        new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href,
        context,
      );
    }
    return nextResolve(specifier, context);
  },
});

const { readInvitationDeliveryConfig, deliverPendingInvitationsWithResend } =
  await import("../src/lib/invitationResend.ts");

const databaseUrl = process.env.DATABASE_URL?.trim();
const config = readInvitationDeliveryConfig();
if (!databaseUrl || !config) {
  throw new Error(
    "Konfigurasi database, email, URL aplikasi, dan secret autentikasi wajib diisi.",
  );
}

const pool = new Pool({ connectionString: databaseUrl });
try {
  const result = await deliverPendingInvitationsWithResend(pool);
  console.log("Hasil pengiriman:", result);
} finally {
  await pool.end();
}
