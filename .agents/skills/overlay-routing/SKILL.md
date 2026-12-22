---
name: overlay-routing
description: Rules for building modals, drawers, and overlays via URL searchParams in Next.js App Router — no route folders for overlays.
---

# Overlay Routing Skill

Use this skill whenever a design calls for a modal, dialog, drawer, or any overlay panel.

## 🚫 Hard Rule

Never create a route folder (`page.tsx`) for a modal or drawer. Overlays are **URL state on the parent page**, not routes.

## 🔗 URL Convention

```
?modal=<name>&<entityId>=<id>     → renders a modal/dialog
?drawer=<name>&<entityId>=<id>    → renders a side drawer
```

- Open: `router.push(`${pathname}?modal=edit&id=${id}`, { scroll: false })`
- Close: `router.back()`
- Read state: `useSearchParams()` — wrap in a shared `useOverlayRoute()` hook in `src/hooks/`.

## 🔄 Internal Overlay State

Transitions **inside** one overlay (e.g. `Form → Loading → Result`, `Form → Success`) are local component state — never put them in the URL. One overlay = one URL state.

## 📄 What Still Gets a Route?

- Detail pages shown as **full pages** in the design (breadcrumb, "Back to List") keep their own route — they are not overlays.
- Server-rendered deep-linkable views.

## ✅ Checklist

- [ ] Overlay opens via `searchParams`, not a nested route.
- [ ] Browser back button closes the overlay (natural `router.back()` behavior).
- [ ] Overlay URL is shareable/bookmarkable.
- [ ] Internal step state stays in `useState`, not the URL.
- [ ] Overlay components live in `components/organisms/` (or a feature subfolder), rendered by the parent page.

## 🧩 `useOverlayRoute` Pattern

```typescript
// src/hooks/useOverlayRoute.ts
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const useOverlayRoute = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const open = (params: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(params).forEach(([k, v]) => next.set(k, v));
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const close = () => router.back();

  return { open, close, searchParams };
};
```
