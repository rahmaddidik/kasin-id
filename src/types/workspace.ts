export type WorkspaceMode = "demo" | "household";

export interface AppWorkspace {
  mode: WorkspaceMode;
  chatEnabled?: boolean;
  cacheScope: string;
  householdId?: string;
  userId?: string;
  sessionHouseholdId?: string;
  householdName?: string;
  role?: "owner" | "member";
  revision?: string;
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
