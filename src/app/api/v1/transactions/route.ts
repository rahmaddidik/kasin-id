import { z } from "zod";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  createHouseholdManualTransaction,
  listHouseholdTransactions,
} from "@/lib/transactionsLedger";
import { manualTransactionCreateSchema } from "@/schemas/transaction.schema";

const listQuerySchema = z.object({
  search: z.string().optional(),
  categoryGroup: z
    .enum(["all", "operasional", "cicilan", "pendidikan", "saving"])
    .optional(),
  type: z.enum(["all", "expense", "income", "transfer"]).optional(),
  accountId: z.string().optional(),
  source: z
    .enum(["all", "voice_ai", "scan_ai", "manual", "autodebit"])
    .optional(),
});

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const { searchParams } = new URL(request.url);
  const parsed = listQuerySchema.safeParse({
    search: searchParams.get("search") ?? undefined,
    categoryGroup: searchParams.get("categoryGroup") ?? undefined,
    type: searchParams.get("type") ?? undefined,
    accountId: searchParams.get("accountId") ?? undefined,
    source: searchParams.get("source") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { message: "Parameter filter transaksi tidak valid." },
      { status: 400 },
    );
  }

  try {
    const result = await listHouseholdTransactions(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data,
    );
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat riwayat transaksi.");
  }
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = manualTransactionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format transaksi tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await createHouseholdManualTransaction(
      getDatabase(),
      resolved.entry.householdId,
      resolved.entry.userId,
      parsed.data,
    );
    return Response.json(created, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menyimpan transaksi.");
  }
}
