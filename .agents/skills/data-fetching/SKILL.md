---
name: data-fetching
description: API integration pattern — shared apiClient, domain services, and TanStack Query hooks. No Redux for server state.
---

# Data Fetching Skill

Use this skill when integrating a backend API: fetching, mutating, or caching server data.

## 🏗️ Layered Pattern

```
Component → useXxxQuery/useXxxMutation (hooks/queries/)
          → xxx.service.ts (services/)
          → apiClient.ts (shared axios instance)
```

- **apiClient** (`src/services/apiClient.ts`): one shared axios instance — base URL, auth header injection, error interceptors.
- **Services** (`src/services/<domain>.service.ts`): flat files per domain exposing typed functions (`getCustomers`, `updateAsset`). No classes unless stateful.
- **Query hooks** (`src/hooks/queries/` or `src/hooks/use<Thing>.ts`): thin TanStack Query wrappers around service functions.

## 🚫 Rules

- Server state lives in **TanStack Query v5 only** — Redux is not used.
- Components never call `apiClient` or services directly — always through a query/mutation hook.
- API response types live in `src/types/`; runtime response validation lives in `src/schemas/` (Zod) when needed.
- Mutations that invalidate lists must call `queryClient.invalidateQueries` with the shared query keys.

## 📝 Service Template

```typescript
// src/services/customer.service.ts
import { apiClient } from './apiClient';
import type { Customer, CustomerListResponse } from '@/types/customer';

export const customerService = {
  list: (params: { page: number; limit: number }) =>
    apiClient.get<CustomerListResponse>('/customers', { params }).then(r => r.data),
  detail: (id: string) =>
    apiClient.get<Customer>(`/customers/${id}`).then(r => r.data),
};
```

## 📝 Query Hook Template

```typescript
// src/hooks/useCustomers.ts
import { useQuery } from '@tanstack/react-query';
import { customerService } from '@/services/customer.service';

export const customerKeys = {
  all: ['customers'] as const,
  list: (params: object) => [...customerKeys.all, 'list', params] as const,
  detail: (id: string) => [...customerKeys.all, 'detail', id] as const,
};

export const useCustomers = (params: { page: number; limit: number }) =>
  useQuery({ queryKey: customerKeys.list(params), queryFn: () => customerService.list(params) });
```

## 🧪 Mock Data

- Place mocks in `src/data/<feature>.mock.ts`.
- Services may return mocks behind a flag during development; mocks are removed once the real API lands.
