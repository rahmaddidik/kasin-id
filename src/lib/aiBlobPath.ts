import { AI_BLOB_PREFIX } from "@/constants/ai";

export function isHouseholdBlobPathname(
  pathname: string,
  householdId: string,
): boolean {
  if (!pathname || !householdId) return false;
  if (pathname.startsWith("/") || pathname.includes("..")) return false;
  if (pathname.includes("\\")) return false;
  const expectedPrefix = `${AI_BLOB_PREFIX}/${householdId}/`;
  return (
    pathname.startsWith(expectedPrefix) &&
    pathname.length > expectedPrefix.length
  );
}
