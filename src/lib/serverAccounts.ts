import "server-only";
import { ledgerStore } from "@/data/ledger.mock";
import { listHouseholdAccounts } from "@/lib/assetsLedger";
import { getDatabase } from "@/lib/db";
import type { Account } from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import { canUseMock } from "@/utils/featureAvailability";

export const getServerAccounts = async (options: {
  mode: WorkspaceMode;
  householdId?: string;
  accessToken?: string;
}): Promise<Account[]> => {
  if (options.mode === "household" && options.householdId) {
    return listHouseholdAccounts(getDatabase(), options.householdId);
  }
  if (canUseMock(options.mode)) {
    return [...ledgerStore.accounts];
  }

  return [];
};
