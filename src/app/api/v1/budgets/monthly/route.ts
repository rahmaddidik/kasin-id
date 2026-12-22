import { resolveHomeApiEntry } from "@/lib/apiEntry";
import {
  configureHouseholdMonthlyBudget,
  readHouseholdMonthlyBudget,
} from "@/lib/budgetsLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { budgetConfigureSchema } from "@/schemas/budget.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  try {
    const budget = await readHouseholdMonthlyBudget(
      getDatabase(),
      resolved.entry.householdId,
    );
    return Response.json(budget, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat budget bulanan.");
  }
}

export async function PUT(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = budgetConfigureSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format budget tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const budget = await configureHouseholdMonthlyBudget(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data,
    );
    return Response.json(budget, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menyimpan konfigurasi budget.");
  }
}
