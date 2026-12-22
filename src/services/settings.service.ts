import { ledgerStore } from "@/data/ledger.mock";
import type { HouseholdSettings } from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

export const settingsService = {
  get: async (
    mode: WorkspaceMode = "household",
  ): Promise<HouseholdSettings> => {
    if (mode === "household") {
      const response = await apiClient.get<HouseholdSettings>(
        "/api/v1/settings",
        { baseURL: "/" },
      );
      return response.data;
    }

    if (canUseMock(mode)) {
      return { ...ledgerStore.householdSettings };
    }

    const response = await apiClient.get<HouseholdSettings>("/settings");
    return response.data;
  },

  update: async (
    payload: Partial<HouseholdSettings>,
    mode: WorkspaceMode = "household",
  ): Promise<HouseholdSettings> => {
    if (mode === "household") {
      const response = await apiClient.patch<HouseholdSettings>(
        "/api/v1/settings",
        payload,
        { baseURL: "/" },
      );
      return response.data;
    }

    if (canUseMock(mode)) {
      ledgerStore.householdSettings = {
        ...ledgerStore.householdSettings,
        ...payload,
      };
      return { ...ledgerStore.householdSettings };
    }

    const response = await apiClient.patch<HouseholdSettings>(
      "/settings",
      payload,
    );
    return response.data;
  },
};
