---
name: component-builder
description: Standard workflow and engineering rules for creating/refactoring React/Next.js components under the DDC Frontend Standard — enforces 4-region structure, comment rules, atomic placement, and file length limits.
---

# Component Builder Skill

Use this skill every time you create or refactor a React/Next.js component in a project that follows the DDC Frontend Standard.

## 📌 Mandatory Checklist Before Writing Code

1. **4-Region Structure**: Components (`src/components/**`) and pages (`src/app/**`) MUST always be split into 4 sequential regions:
   - `// #region IMPORT`
   - `// #region INTERFACE`
   - `// #region MAIN RENDER`
   - `// #region STYLES`
   - Region markers are **ONLY** for components/pages. Non-component files (`src/types/`, `src/constants/`, `src/schemas/`, `src/utils/`, `src/hooks/`, `src/services/`, `src/theme/`, `src/data/`, root `src/*.ts`) MUST NOT use `// #region` / `// #endregion` — write plain code.
2. **Comment Restriction**: No arbitrary/inline comments. Inside components/pages, only `// #region ...` and `// #endregion` markers are allowed.
3. **500 Line Limit**: If a file approaches or exceeds 500 lines, immediately split it into sub-components (atoms/molecules/extracted hooks).
4. **Atomic Design Placement**:
   - `atoms/`: Button, Input, Badge, Icon, Spinner.
   - `molecules/`: SearchInput, MetricCard, DateRangePicker, form field wrappers.
   - `organisms/`: DataTable, Sidebar, HeaderBar, WizardStep.
   - `templates/`: MainLayout, DashboardLayout, ReportLayout.
   - Folder names are **plural**; files are flat `PascalCase.tsx` with **no** `.atom`/`.molecule` suffix.
5. **Form Handling**: Every form MUST use `react-hook-form` + `zod` (`@hookform/resolvers/zodResolver`).
   - Define the schema in `src/schemas/` and type the form with `z.infer<typeof schema>` — never duplicate a manual interface.
   - Wrap forms with `FormProvider` and use shared `Form*` input molecules from `src/components/molecules/`.
   - Submit via `handleSubmit((values) => { ... })`, not a direct `onClick`.
   - Reusable form/dialog components take `onSubmit?: (values: SchemaType) => void` in their props interface.

## MUI Component Selection (Mandatory)

- Use the semantic MUI component for every interactive control: `Button` for actions, `IconButton` for icon-only actions, `Chip` for compact options and filters, `Tabs`/`Tab` for view switches, `Fab` for floating or prominent circular actions, `BottomNavigation`/`BottomNavigationAction` for bottom navigation, and `ListItemButton` for interactive rows.
- Direct `ButtonBase` imports and usage in application components are forbidden. Choose the closest semantic MUI component and customize it through the theme when needed.
- Reuse existing shared components (for example, `SegmentedTabGroup`) before creating new ones. Extract genuinely reusable composites into generic atoms or molecules backed by semantic MUI components.
- Maintain accessible roles, keyboard interaction, focus, selected/disabled states, link semantics and form button types when refactoring controls.
- Follow `theme-styling` for variants, overrides and the limits on `sx`.

## 📝 Component Blueprint Template

```tsx
// #region IMPORT
import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { generateSxStyle } from '@/utils/generateSxStyle';
// #endregion

// #region INTERFACE
export interface ExampleComponentProps {
  title: string;
  subtitle?: string;
  onAction?: () => void;
}
// #endregion

// #region MAIN RENDER
export const ExampleComponent: React.FC<ExampleComponentProps> = ({
  title,
  subtitle,
  onAction,
}) => {
  return (
    <Box sx={styles.container}>
      <Box sx={styles.textWrapper}>
        <Typography variant="h6">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
      {onAction && (
        <Button variant="contained" color="primary" onClick={onAction}>
          Submit
        </Button>
      )}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    p: 2,
  },
  textWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 0.5,
  },
});
// #endregion
```

## 🔀 Feature Co-location

Components consumed by a single feature may be grouped in a subfolder (`src/components/organisms/<feature>/`). Split supporting definitions into sibling files named by their consumer:

- `<name>.columns.tsx` — table column definitions (JSX).
- `<name>.filters.ts` — filter configuration.
- `<name>.actions.ts` — row/action factories.

These files belong next to their component — NOT in `constants/`, `types/`, or `schemas/`, and never merged into one mixed "variables" file.
