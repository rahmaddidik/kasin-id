import type { HouseholdInvitation } from "@/types/domain";
import { apiClient } from "./apiClient";

export const invitationService = {
  prepare: async (token: string) => {
    await apiClient.post(
      "/api/v1/invitations/prepare",
      { token },
      { baseURL: "/" },
    );
  },
  list: async (): Promise<HouseholdInvitation[]> => {
    const response = await apiClient.get<HouseholdInvitation[]>(
      "/api/v1/invitations",
      { baseURL: "/" },
    );
    return response.data;
  },
  queue: async (email: string): Promise<HouseholdInvitation[]> => {
    const response = await apiClient.post<HouseholdInvitation[]>(
      "/api/v1/invitations",
      { email },
      { baseURL: "/" },
    );
    return response.data;
  },
  revoke: async (id: string): Promise<HouseholdInvitation[]> => {
    const response = await apiClient.delete<HouseholdInvitation[]>(
      `/api/v1/invitations/${id}`,
      { baseURL: "/" },
    );
    return response.data;
  },
};
