"use client";

import type { AlertColor } from "@mui/material/Alert";
import {
  createContext,
  type ReactNode,
  useCallback,
  useMemo,
  useState,
} from "react";
import { Snackbar } from "@/components/molecules/Snackbar";

export interface SnackbarContextValue {
  showSnackbar: (message: string, severity?: AlertColor) => void;
}

export const SnackbarContext = createContext<SnackbarContextValue | undefined>(
  undefined,
);

interface SnackbarState {
  open: boolean;
  message: string;
  severity: AlertColor;
}

const INITIAL_STATE: SnackbarState = {
  open: false,
  message: "",
  severity: "success",
};

export interface SnackbarProviderProps {
  children: ReactNode;
}

export const SnackbarProvider = ({ children }: SnackbarProviderProps) => {
  const [state, setState] = useState<SnackbarState>(INITIAL_STATE);

  const showSnackbar = useCallback(
    (message: string, severity: AlertColor = "success") => {
      setState({ open: true, message, severity });
    },
    [],
  );

  const handleClose = useCallback(() => {
    setState((current) => ({ ...current, open: false }));
  }, []);

  const value = useMemo(() => ({ showSnackbar }), [showSnackbar]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <Snackbar
        open={state.open}
        message={state.message}
        severity={state.severity}
        onClose={handleClose}
      />
    </SnackbarContext.Provider>
  );
};
