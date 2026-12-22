import "server-only";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  WORKSPACE_CHANGED_CODE,
  WORKSPACE_IDENTITY_HEADER,
} from "@/constants/workspace";
import { getAppEntry } from "@/lib/appEntry";
import { workspaceIdentity } from "@/utils/workspaceIdentity";

export async function resolveWorkspaceApiEntry(
  expectedIdentity?: string | null,
) {
  const entry = await getAppEntry();
  const expected =
    expectedIdentity ?? (await headers()).get(WORKSPACE_IDENTITY_HEADER);
  if (
    expected &&
    entry.kind !== "retry" &&
    (entry.kind !== "home" ||
      expected !==
        workspaceIdentity(entry.userId, entry.householdId, entry.role))
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          code: WORKSPACE_CHANGED_CODE,
          message: "Akses buku kas telah berubah.",
        },
        { status: 409 },
      ),
    };
  }
  return { ok: true as const, entry };
}

export async function resolveHomeApiEntry(expectedIdentity?: string | null) {
  const resolved = await resolveWorkspaceApiEntry(expectedIdentity);
  if (!resolved.ok) return resolved;
  const { entry } = resolved;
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
