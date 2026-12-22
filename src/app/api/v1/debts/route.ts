import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import {
  createHouseholdDebt,
  readHouseholdDebtOverview,
} from "@/lib/debtsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { debtFormSchema } from "@/schemas/asset.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  try {
    return Response.json(
      await readHouseholdDebtOverview(
        getDatabase(),
        resolved.entry.householdId,
      ),
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat ringkasan cicilan.");
  }
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = debtFormSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format cicilan tidak valid.",
      },
      { status: 400 },
    );
  try {
    return Response.json(
      await createHouseholdDebt(
        getDatabase(),
        resolved.entry.householdId,
        parsed.data,
      ),
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal menambahkan cicilan.");
  }
}
