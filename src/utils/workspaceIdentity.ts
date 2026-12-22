import type { AppWorkspace } from "@/types/workspace";

export const workspaceIdentity = (
  userId: string | undefined,
  householdId: string | undefined,
  role: AppWorkspace["role"],
) =>
  userId && householdId && role
    ? JSON.stringify([userId, householdId, role])
    : null;
