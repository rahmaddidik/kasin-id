"use client";

// #region IMPORT
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useSignOutMutation } from "@/hooks/queries/useAuth";
import { useSnackbar } from "@/hooks/useSnackbar";

// #endregion

// #region INTERFACE
interface AccountSignOutProps {
  showSwitchAccount?: boolean;
}
// #endregion

// #region MAIN RENDER
export function AccountSignOut({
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
        variant="text"
        color="error"
        fullWidth
        size="large"
        disabled={signOut.isPending}
        loading={signOut.isPending && signOut.variables !== "switch"}
        onClick={() => handleAction()}
      >
        Keluar
      </Button>
    </Stack>
  );
}
// #endregion

// #region STYLES
// #endregion
