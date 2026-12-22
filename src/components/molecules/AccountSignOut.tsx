"use client";

// #region IMPORT
import Button from "@mui/material/Button";
import { useSignOutMutation } from "@/hooks/queries/useAuth";

// #endregion

// #region INTERFACE
interface AccountSignOutProps {
  accountPage?: boolean;
}
// #endregion

// #region MAIN RENDER
export function AccountSignOut({ accountPage = false }: AccountSignOutProps) {
  const signOut = useSignOutMutation();

  return (
    <Button
      variant={accountPage ? "text" : "outlined"}
      color={accountPage ? "error" : "primary"}
      fullWidth={accountPage}
      size={accountPage ? "large" : "medium"}
      sx={accountPage ? { bgcolor: "error.light" } : undefined}
      loading={signOut.isPending}
      onClick={() => signOut.mutate()}
    >
      {accountPage ? "Keluar dari akun" : "Keluar"}
    </Button>
  );
}
// #endregion

// #region STYLES
// #endregion
