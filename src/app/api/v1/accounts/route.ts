import { resolveHomeApiEntry } from "@/lib/apiEntry";
import {
  createHouseholdAccount,
  listHouseholdAccounts,
} from "@/lib/assetsLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { accountFormSchema } from "@/schemas/asset.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  try {
    const accounts = await listHouseholdAccounts(
      getDatabase(),
      resolved.entry.householdId,
    );
    return Response.json(accounts, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat daftar rekening.");
  }
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = accountFormSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message: parsed.error.issues[0]?.message ?? "Format akun tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await createHouseholdAccount(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data,
      new Date(),
      resolved.entry.userId,
    );
    return Response.json(created, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menambahkan akun baru.");
  }
}
