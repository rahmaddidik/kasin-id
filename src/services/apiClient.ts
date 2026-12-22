import axios from "axios";
import { env } from "@/constants/env";
import {
  WORKSPACE_CHANGED_CODE,
  WORKSPACE_IDENTITY_HEADER,
} from "@/constants/workspace";
import {
  getWorkspaceRequestIdentity,
  notifyWorkspaceChanged,
} from "@/lib/workspaceRequest";
import {
  FEATURE_UNAVAILABLE_CODE,
  FeatureUnavailableError,
} from "@/utils/featureAvailability";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

apiClient.interceptors.request.use(async (config) => {
  if (typeof window !== "undefined") {
    try {
      const target = new URL(apiClient.getUri(config), window.location.origin);
      if (
        target.origin === window.location.origin &&
        target.pathname.startsWith("/api/v1/")
      ) {
        const identity = getWorkspaceRequestIdentity();
        if (identity) config.headers.set(WORKSPACE_IDENTITY_HEADER, identity);
        return config;
      }
      if (config.headers.Authorization) return config;
      const { getSession } = await import("next-auth/react");
      const session = await getSession();
      if (session?.accessToken) {
        config.headers.Authorization = `Bearer ${session.accessToken}`;
      }
    } catch {
      return config;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as
        | { code?: string; message?: string }
        | undefined;
      if (data?.code === WORKSPACE_CHANGED_CODE) {
        const identity = error.config?.headers.get(WORKSPACE_IDENTITY_HEADER);
        if (typeof identity === "string") notifyWorkspaceChanged(identity);
      }
      if (
        error.response?.status === 501 ||
        data?.code === FEATURE_UNAVAILABLE_CODE
      ) {
        return Promise.reject(new FeatureUnavailableError(data?.message));
      }
      return Promise.reject(
        Object.assign(new Error(data?.message || error.message), {
          status: error.response?.status,
          code: data?.code,
        }),
      );
    }
    return Promise.reject(
      error instanceof Error ? error : new Error("Terjadi kesalahan jaringan"),
    );
  },
);
