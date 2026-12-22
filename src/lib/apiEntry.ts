import "server-only";
import { getAppEntry } from "@/lib/appEntry";

export async function resolveHomeApiEntry() {
  const entry = await getAppEntry();
  if (entry.kind === "login") {
    return {
      ok: false as const,
      response: Response.json({ message: "Unauthorized" }, { status: 401 }),
    };
  }
  if (entry.kind === "retry") {
    return {
      ok: false as const,
      response: Response.json(
        { message: "Sesi belum dapat diperiksa. Silakan coba lagi." },
        { status: 503 },
      ),
    };
  }
  if (entry.kind !== "home") {
    return {
      ok: false as const,
      response: Response.json(
        { message: "Buku kas belum tersedia." },
        { status: 403 },
      ),
    };
  }
  return { ok: true as const, entry };
}
