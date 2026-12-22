import type { SxProps, Theme } from "@mui/material/styles";

type SxStyleMap = Record<string, SxProps<Theme>>;

export const generateSxStyle = <T extends SxStyleMap>(styles: T): T => styles;
