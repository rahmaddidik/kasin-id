"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { QUERY_CACHE_MAX_AGE } from "@/constants/workspace";
import { isFeatureUnavailableError } from "@/utils/featureAvailability";
import { isUnavailableQueryData } from "@/utils/queryError";

export interface QueryProviderProps {
  children: ReactNode;
}

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: typeof window === "undefined" ? Infinity : QUERY_CACHE_MAX_AGE,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: (failureCount, error) =>
          !isFeatureUnavailableError(error) &&
          !isUnavailableQueryData(error) &&
          failureCount < 1,
      },
    },
  });

export const QueryProvider = ({ children }: QueryProviderProps) => {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};
