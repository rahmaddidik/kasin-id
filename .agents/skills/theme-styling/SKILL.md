---
name: theme-styling
description: Guidelines for styling MUI components with the Theme-First Approach — theme tokens and variants first, generateSxStyle strictly for one-off layouts.
---

# Theme-First Styling Skill

Use this skill to guide UI styling so MUI components stay consistent and free of redundant inline `sx`.

## 🎨 Theme-First Principle (Zero Redundant SX)

- **Typography**: Use the `variant` prop (`h1`–`h6`, `subtitle1`, `subtitle2`, `body1`, `body2`, `caption`, `overline`) and the `color` prop (`text.primary`, `text.secondary`, `error.main`, etc.).
  - ❌ Wrong: `<Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#111' }}>`
  - ✅ Right: `<Typography variant="subtitle2">`
- **Button**: Use `variant="contained" | "outlined" | "text"` and `color="primary" | "secondary" | "error"`.
- **Inputs & Badges**: Use built-in MUI props already overridden in `src/theme/`.
- **Rule**: Before adding any visual value (color, font, spacing, radius, shadow), check the theme files. If the design shows a value that doesn't match a token, report it or map it to the nearest token — never hardcode.

## Interactive Components and Shared Styling (Mandatory)

- Start with semantic MUI components and their standard `variant`, `color`, `size`, `disabled`, `selected` and related props. Direct application usage of `ButtonBase` is forbidden.
- Reuse existing `src/theme/components.ts` configuration first. Add MUI `defaultProps`, `styleOverrides` or narrowly scoped theme variants when the design requires reusable customization. Use TypeScript module augmentation for custom variants and existing theme tokens for visual values.
- Centralize typography, colors, borders, radius, dimensions and interaction states (hover, focus-visible, active, selected, disabled) in the theme or a reusable styled generic component. Keep overrides scoped so existing consumers retain their design.
- When customization includes reusable composition or behavior, create or extend a generic atom/molecule built on semantic MUI components with a typed, semantic prop API. Use theme-aware `styled` for reusable custom component styling and prevent custom props from leaking to the DOM.
- Minimize both inline `sx` and repeated `generateSxStyle` declarations. Keep feature-level `sx` for unique layout and dynamic positioning only; do not recreate shared control variants in feature styles or use inline `style` for standard visual properties.

## 📐 When to Use `generateSxStyle`?

`generateSxStyle` is **ONLY** allowed for:

1. Specific layout positioning (Flexbox `display: 'flex'`, `justifyContent`, `alignItems`, `gap`).
2. CSS Grid layout (`display: 'grid'`, `gridTemplateColumns`).
3. Dynamic/specific margin & padding on page or card wrappers.
4. Absolute/fixed positioning (e.g. floating action bar, overlay).

## 🛠️ Helper Implementation (`src/utils/generateSxStyle.ts`)

```typescript
import type { SxProps, Theme } from '@mui/material/styles';

type SxStyleMap = Record<string, SxProps<Theme>>;

export const generateSxStyle = <T extends SxStyleMap>(styles: T): T => styles;
```

Usage always lives in the `#region STYLES` block at the bottom of the component file:

```tsx
// #region STYLES
const styles = generateSxStyle({
  container: { display: 'flex', gap: 2, p: 2 },
});
// #endregion
```

## 🧱 Theme File Layout (`src/theme/`)

- `tokens.ts` — raw design tokens (from Figma).
- `palette.ts`, `typography.ts`, `components.ts` — token composition & MUI overrides.
- `theme.ts` — `createTheme` assembly.
- `fonts.ts` — `next/font` definitions.
- `ThemeRegistry.tsx` — client provider.
- `index.ts` — barrel export.
