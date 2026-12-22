"use client";

import { createContext, useContext } from "react";

export interface ShellHeaderContextValue {
  headerSlot: HTMLDivElement | null;
  registerHeader: () => () => void;
  scrollToTop: () => void;
}

export const ShellHeaderContext = createContext<ShellHeaderContextValue | null>(
  null,
);

export const useShellHeader = () => useContext(ShellHeaderContext);
