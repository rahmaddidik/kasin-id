export type WorkspaceMode = "demo" | "household";

export interface AppWorkspace {
  mode: WorkspaceMode;
  cacheScope: string;
  householdId?: string;
  householdName?: string;
  role?: "owner" | "member";
  profile?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export interface HouseholdMembership {
  id: string;
  name: string;
  role: "owner" | "member";
  completed: boolean;
  isDefault: boolean;
}
