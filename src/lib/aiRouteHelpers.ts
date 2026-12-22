import { NextResponse } from "next/server";
import type { z } from "zod";
import { AI_MAX_MEDIA_BYTES } from "@/constants/ai";
import { resolveWorkspaceApiEntry } from "@/lib/apiEntry";
import { getSessionServer } from "@/lib/auth";
import { FEATURE_UNAVAILABLE_CODE } from "@/utils/featureAvailability";

export async function parseAuthenticatedAiRequest<T>(
  request: Request,
  schema: z.ZodType<T>,
  invalidMessage: string,
  options?: { allowHousehold?: boolean; demoSchema?: z.ZodType<T> },
): Promise<
  | {
      ok: true;
      data: T;
      mode: "demo" | "household";
      accessToken?: string;
      householdId?: string;
      userId?: string;
    }
  | { ok: false; response: NextResponse }
> {
  const resolved = await resolveWorkspaceApiEntry();
  if (!resolved.ok) return resolved;
  const { entry } = resolved;
  if (entry.kind === "login") {
    return {
      ok: false,
      response: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
    };
  }
  if (entry.kind === "retry") {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Sesi belum dapat diperiksa. Silakan coba lagi." },
        { status: 503 },
      ),
    };
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > Math.ceil(AI_MAX_MEDIA_BYTES / 3) * 4 + 512_000) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Ukuran file terlalu besar. Maksimal 6 MB." },
        { status: 413 },
      ),
    };
  }
  if (entry.kind === "home") {
    if (!options?.allowHousehold) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            code: FEATURE_UNAVAILABLE_CODE,
            message: "Fitur Kasin.ID belum tersedia untuk buku kas Google.",
          },
          { status: 501 },
        ),
      };
    }

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return {
        ok: false,
        response: NextResponse.json(
          { message: invalidMessage },
          { status: 400 },
        ),
      };
    }

    return {
      ok: true,
      data: parsed.data,
      mode: "household",
      householdId: entry.householdId,
      userId: entry.userId,
    };
  }
  if (entry.kind !== "demo") {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Akses ditolak." },
        { status: 403 },
      ),
    };
  }

  const session = await getSessionServer();
  if (session?.authProvider !== "demo") {
    return {
      ok: false,
      response: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
    };
  }

  const body = await request.json().catch(() => null);
  const parsed = (options?.demoSchema ?? schema).safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json({ message: invalidMessage }, { status: 400 }),
    };
  }

  return {
    ok: true,
    data: parsed.data,
    mode: "demo",
    accessToken: session.accessToken,
  };
}
