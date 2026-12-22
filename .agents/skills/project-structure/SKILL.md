---
name: project-structure
description: Folder conventions, file placement, and naming rules for projects adopting the DDC Frontend Standard (Next.js App Router + atomic design).
---

# Project Structure Skill

Use this skill when adding files, folders, routes, or deciding where code belongs.

## 🗂️ Required Top-Level Layout (`src/`)

```
src/
├── app/                    # App Router: pages, layouts, route groups, api routes
├── components/
│   ├── atoms/              # Smallest elements (Button, Input, Badge, Icon)
│   ├── molecules/          # Atom combinations (SearchInput, MetricCard, form inputs)
│   ├── organisms/          # Functional units (DataTable, Sidebar, HeaderBar)
│   └── templates/          # Structural layouts (MainLayout, DashboardLayout)
├── constants/              # Runtime constants ONLY — no types/interfaces
├── data/                   # Mock data (*.mock.ts)
├── hooks/                  # Custom hooks + queries/ (TanStack Query hooks)
├── lib/                    # Third-party client setup/wrappers
├── providers/              # React providers (QueryClient, Session, Theme)
├── schemas/                # Zod schemas — types derived via z.infer
├── services/               # API layer: apiClient.ts + *.service.ts
├── theme/                  # tokens → palette/typography/components → theme
├── types/                  # Pure compile-time types — no runtime code
└── utils/                  # Helpers, adapters, formatters, generateSxStyle.ts
```

## 📏 Placement Rules

- **constants/**: static strings, `as const` objects, config keys, path maps. An `interface`/`type` here is a violation.
- **types/**: domain DTOs, API response envelopes, cross-module prop types. Any runtime code here is a violation.
- **schemas/**: Zod schemas for API responses and forms. Never write a manual interface duplicating a schema shape.
- **data/**: `*.mock.ts` only — removed/replaced when the real API lands.
- **components/**: atomic design, plural folders, flat `PascalCase.tsx` files — no `.atom`/`.molecule` suffix.
- **app/**: routes only — `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, route groups `(app)`/`(auth)`. Modals/drawers are NOT routes — see the `overlay-routing` skill.

## 🔀 Feature Co-location

Supporting definitions live next to their consumer, named by it:

- `<name>.columns.tsx` — table column defs (JSX).
- `<name>.filters.ts` — filter configs.
- `<name>.actions.ts` — action factories.
- `<name>.mock.ts` — feature mock data (or under `src/data/` for shared mocks).

Never dump these into `constants/`, `types/`, `schemas/`, or one mixed "variables" file.

## 🧭 Route Conventions

- Health check: `app/healthz`.
- Auth/error pages: `app/(auth)/login`, `app/(auth)/403`, `app/(auth)/404`.
- API routes: `app/api/v1/...`.
