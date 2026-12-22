"use client";

// #region IMPORT
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useSignOutMutation } from "@/hooks/queries/useAuth";
import { useSnackbar } from "@/hooks/useSnackbar";

// #endregion

// #region INTERFACE
interface AccountSignOutProps {
  accountPage?: boolean;
  showSwitchAccount?: boolean;
}
// #endregion

// #region MAIN RENDER
export function AccountSignOut({
  accountPage = false,
  showSwitchAccount = false,
}: AccountSignOutProps) {
  const signOut = useSignOutMutation();
  const { showSnackbar } = useSnackbar();

  const handleAction = (action?: "switch") => {
    signOut.mutate(action, {
      onError: () =>
        showSnackbar("Gagal keluar dari akun. Coba lagi.", "error"),
    });
  };

  return (
    <Stack spacing={2}>
      {showSwitchAccount && (
        <Button
          variant="outlined"
          fullWidth
          size="large"
          disabled={signOut.isPending}
          loading={signOut.isPending && signOut.variables === "switch"}
          onClick={() => handleAction("switch")}
        >
          Ganti Akun
        </Button>
      )}
      <Button
        variant={accountPage ? "text" : "outlined"}
        color={accountPage ? "error" : "primary"}
        fullWidth={accountPage}
        size={accountPage ? "large" : "medium"}
        sx={accountPage ? { bgcolor: "error.light" } : undefined}
        disabled={signOut.isPending}
        loading={signOut.isPending && signOut.variables !== "switch"}
        onClick={() => handleAction()}
      >
        {accountPage ? "Keluar dari akun" : "Keluar"}
      </Button>
    </Stack>
  );
}
// #endregion

// #region STYLES
// #endregion
