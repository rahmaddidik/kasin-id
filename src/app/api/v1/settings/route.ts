import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { listHouseholdMemberships } from "@/lib/googleAccount";
import {
  readHouseholdSettings,
  updateHouseholdDetails,
  updateUserPrivacyMasked,
} from "@/lib/householdSettings";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  householdDetailsSchema,
  privacyPreferenceSchema,
} from "@/schemas/settings.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const db = getDatabase();
  const [settings, memberships] = await Promise.all([
    readHouseholdSettings(
      db,
      resolved.entry.householdId,
      resolved.entry.userId,
    ),
    listHouseholdMemberships(db, resolved.entry.userId),
  ]);
  if (!settings) {
    return Response.json(
      { message: "Pengaturan buku kas tidak ditemukan." },
      { status: 404 },
    );
  }
  return Response.json(
    { ...settings, memberships },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

export async function PATCH(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = privacyPreferenceSchema.strict().safeParse(body);
  const details = householdDetailsSchema.safeParse(body);
  if (!parsed.success && !details.success)
    return Response.json(
      { message: "Format pengaturan tidak valid." },
      { status: 400 },
    );
  let settings: Awaited<ReturnType<typeof readHouseholdSettings>>;
  try {
    settings = parsed.success
      ? await updateUserPrivacyMasked(
          getDatabase(),
          resolved.entry.householdId,
          resolved.entry.userId,
          parsed.data.privacyMasked,
        )
      : details.success
        ? await updateHouseholdDetails(
            getDatabase(),
            resolved.entry.householdId,
            resolved.entry.userId,
            details.data,
          )
        : null;
  } catch (error) {
    return handleLedgerError(error, "Gagal menyimpan pengaturan.");
  }
  if (!settings) {
    return Response.json(
      { message: "Pengaturan buku kas tidak ditemukan." },
      { status: 404 },
    );
  }
  const memberships = await listHouseholdMemberships(
    getDatabase(),
    resolved.entry.userId,
  );
  return Response.json(
    { ...settings, memberships },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
