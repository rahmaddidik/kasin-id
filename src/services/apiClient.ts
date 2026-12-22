import axios from "axios";
import { env } from "@/constants/env";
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
  if (typeof window !== "undefined" && !config.headers.Authorization) {
    try {
      const target = new URL(apiClient.getUri(config), window.location.origin);
      if (
        target.origin === window.location.origin &&
        target.pathname.startsWith("/api/v1/")
      ) {
        return config;
      }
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
      if (
        error.response?.status === 501 ||
        data?.code === FEATURE_UNAVAILABLE_CODE
      ) {
        return Promise.reject(new FeatureUnavailableError(data?.message));
      }
      return Promise.reject(new Error(data?.message || error.message));
    }
    return Promise.reject(
      error instanceof Error ? error : new Error("Terjadi kesalahan jaringan"),
    );
  },
);
