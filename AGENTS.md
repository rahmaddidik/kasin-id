# Kasin.ID — Agent Instructions & Engineering Rules

This document is the primary reference for AI agents and engineers working on **Kasin.ID (Rumah Tangga Cashflow & AI)**, adopting the **DDC Frontend Standard**.

See `DEVELOPMENT_PLAN.md` for phase progress, architecture decisions, and design-review resolutions.

---

## 🛠️ 1. Technical Stack & Standards

- **Framework**: Next.js 16 (App Router)
  - Use React Server Components (RSC) for data-heavy pages.
  - Server Actions & Route Handlers (`app/api/v1/...`) for backend/AI integration.
  - Streaming SSR with `Suspense` where appropriate.
- **Language**: TypeScript (strict mode).
- **Code Quality & Linter**: Biome (`@biomejs/biome`) — formatting, import sorting, and lint rules.
- **UI Library**: MUI v9 (`@mui/material`, `@mui/system`)
  - **Theme-First Architecture**: colors, fonts (`Plus Jakarta Sans`), font sizes, border-radius, and padding are standardized in `src/theme/`.
- **Icons**: `lucide-react` only — `@mui/icons-material` is intentionally not installed.
- **Forms**: `react-hook-form` + `zod` (`@hookform/resolvers/zod`). Formik is not used.
- **Server State**: `@tanstack/react-query` v5. Redux is not used.
- **HTTP**: `axios` through a shared `apiClient` in `src/services/`. Services support `NEXT_PUBLIC_USE_MOCK_API` while backend endpoints are in progress.
- **Auth**: `next-auth` + `src/proxy.ts`.
- **AI (Voice & OCR)**: Gemini multimodal API invoked server-side via Next.js Route Handlers.

---

## 📜 2. Mandatory Engineering & Coding Rules

Every time you write or refactor code, you **MUST** follow these rules:

### Rule 1: Comments Rule (Hard Comment Ban)
* Writing arbitrary/inline comments in code files is **STRICTLY FORBIDDEN**.
* The **ONLY** allowed comments are region grouping markers:
  ```typescript
  // #region REGION_NAME
  ...
  // #endregion
  ```

### Rule 2: File Length Constraint
* If a file/component exceeds **500 lines of code**, it **MUST** be split into sub-components (atoms/molecules), extracted custom hooks, or sub-views.

### Rule 3: 4-Region Component Structure (Mandatory Component Layout)
Every React component file (`src/components/**`) and page (`src/app/**`) **MUST** be organized in this exact 4-region order:
1. `// #region IMPORT` — all external/internal imports, types, utils, style helpers.
2. `// #region INTERFACE` — TypeScript interfaces, prop types, local enums.
3. `// #region MAIN RENDER` — the React component: hooks, handlers, returned JSX.
4. `// #region STYLES` — `generateSxStyle({...})` declarations for unique layout (if any).

**Scope rule**: Region markers are **ONLY** for files under `src/components/` and `src/app/`. Non-component files (`src/types/`, `src/constants/`, `src/schemas/`, `src/utils/`, `src/hooks/`, `src/services/`, `src/theme/`, `src/data/`, `src/providers/`, `src/lib/`, root `src/*.ts`) **MUST NOT** use `// #region` / `// #endregion` — write plain code.

### Rule 4: Theme-First Styling & `generateSxStyle` Rules
* **Principle**: Use built-in MUI variants (`variant="body1"`, `variant="contained"`, `color="primary"`) and theme tokens. Never repeat typography/color styling in `sx` props.
* **`generateSxStyle` usage**: ONLY for genuinely unique/one-off styling:
  1. Specific layout positioning (Flex container, Grid layout, absolute positioning).
  2. Dynamic spacing/margin on containers.
  3. Unique composite shapes.

### Rule 5: Overlay Routing (Modal, Drawer & Bottom Sheet)
* **DO NOT** create route folders (`page.tsx`) for modals, drawers, or bottom sheets.
* All overlays are controlled by `searchParams` on the parent page or shell: `?modal=<name>&<entityId>=<id>`, `?drawer=<name>&<entityId>=<id>`, or `?sheet=<name>`.
* Open an overlay with `router.push(url, { scroll: false })`. Close with `router.back()`. Use the shared `useOverlayRoute()` hook in `src/hooks/`.
* Transition state **inside** a single overlay (e.g. `Form → Loading → Result` or `Transfer → Account Picker`) is local component state — never put it in the URL.
* Pages that appear as **full pages** in the design (Back button / top bar navigation) still get their own route.

### Rule 6: Design Consistency & Iconography
* **Design consistency**: Before adding or changing colors, fonts, spacing, border-radius, shadows, or any visual value, check `src/theme/` and existing components. Use MUI theme tokens; never hardcode new values.
* **Icon library**: Use `lucide-react` for all icons. Never hardcode SVG icons except explicit brand emblems if approved.

---

## 📁 3. Modular Architecture (Folder Conventions)

Directories MUST follow this separation of concerns:

* `src/hooks/`: Custom React hooks for state logic, fetchers, and `queries/` for TanStack Query hooks.
* `src/utils/`: Helper & utility functions — formatting, adapters, calculations. Includes `generateSxStyle.ts`.
* `src/constants/`: Runtime constants ONLY — static strings, enums/`as const` objects, config keys, path maps. **NO** `interface`/`type` here.
* `src/types/`: Pure TypeScript types & interfaces (compile-time only) — domain DTOs, API response envelopes, cross-module props. No runtime code.
* `src/schemas/`: Zod schemas for runtime validation (API responses, forms). Derive types via `z.infer` — never duplicate an interface for a shape that already has a schema.
* `src/data/`: Mock data (`*.mock.ts`) — removed/replaced during API integration.
* `src/components/`:
  * `atoms/`: Smallest elements (Logo, StatusPill, AmountDisplay, LoadingSpinner).
  * `molecules/`: Atom combinations (SearchInput, MetricCard, FormTextField, FormSelectField, EmptyState).
  * `organisms/`: Self-contained functional units (BottomNav, BottomSheet, QuickInputSheet, DialogConfirm).
  * `templates/`: Structural layouts (MobileAppShell).
  * **Feature co-location**: Components used by a single feature may be grouped in a subfolder (`src/components/organisms/<feature>/`). Supporting definitions are split into sibling files: `<name>.columns.tsx`, `<name>.filters.ts`, `<name>.actions.ts`.
* `src/services/`: API client services (`*.service.ts`), shared `apiClient.ts`.
* `src/providers/`: React context/providers (QueryClient, Session, Theme registry, Snackbar).
* `src/lib/`: Third-party client setup/wrappers (NextAuth, Gemini server client).
* `src/theme/`: Theme token definitions — `tokens.ts` → `palette.ts` / `typography.ts` / `components.ts` → `theme.ts`; `fonts.ts` (`next/font`), `ThemeRegistry.tsx`, `index.ts`.

### Naming Conventions
- Atomic folders are **plural**: `atoms`, `molecules`, `organisms`, `templates`.
- Component files are flat `PascalCase.tsx` — **no** `.atom`/`.molecule` suffix.
- Service files: `<domain>.service.ts`. Hook files: `use<Thing>.ts`.
- Page routes use App Router conventions: `page.tsx`, `layout.tsx`, `loading.tsx`, route groups `(app)`/`(auth)`.

---

## ✅ 4. Verification Commands

Run these before declaring a task complete:

```bash
npm run lint          # biome check
npm run lint:fix      # biome check --write (format + organize imports + autofix)
npm run typecheck     # tsc --noEmit
npm run verify        # lint + typecheck
npm run build         # next build (required for routing/RSC changes)
npm run dev           # http://localhost:3000
```

---

## 📦 5. Skills

Task-specific guidelines live in `.agents/skills/`:

| Skill | When to use |
|---|---|
| `component-builder` | Creating or refactoring any component/page — enforces 4-region structure, atomic placement, form rules |
| `theme-styling` | Any styling work — theme-first tokens, `generateSxStyle` boundaries |
| `project-structure` | Adding files/folders — naming, placement, co-location, service patterns |
| `overlay-routing` | Building modals/drawers/bottom sheets — searchParams-driven overlays |
| `data-fetching` | API integration — apiClient, services, TanStack Query hooks |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
