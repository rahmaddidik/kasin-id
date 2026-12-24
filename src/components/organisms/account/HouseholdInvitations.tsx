"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { Copy } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { FormTextField } from "@/components/molecules/FormTextField";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { SectionHeader } from "@/components/molecules/SectionHeader";
import { HouseholdInvitationsSkeleton } from "@/components/organisms/account/HouseholdInvitationsSkeleton";
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  useInvitationsQuery,
  useQueueInvitation,
  useRevokeInvitation,
} from "@/hooks/queries/useInvitations";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type InvitationFormData,
  invitationFormSchema,
} from "@/schemas/invitation.schema";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function HouseholdInvitations() {
  const { mode, role } = useAppWorkspace();
  const { searchParams, open, close } = useOverlayRoute();
  const query = useInvitationsQuery();
  const queue = useQueueInvitation();
  const revoke = useRevokeInvitation();
  const { showSnackbar } = useSnackbar();
  const form = useForm<InvitationFormData>({
    resolver: zodResolver(invitationFormSchema),
    defaultValues: { email: "" },
  });

  const modal = searchParams.get(OVERLAY_PARAM.modal);
  const targetId = searchParams.get(OVERLAY_PARAM.id);
  const selectedInvitation =
    query.data?.find((item) => item.id === targetId) ?? null;

  const submit = (email: string) =>
    queue.mutate(email, {
      onSuccess: (items) => {
        form.reset();
        const created = items.find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
        );
        if (created?.deliveryStatus === "sent") {
          showSnackbar("Undangan berhasil dikirim ke email");
        } else if (created?.deliveryStatus === "failed") {
          showSnackbar(
            "Email gagal dikirim. Kamu tetap bisa menyalin tautan undangan.",
            "warning",
          );
        } else {
          showSnackbar("Undangan masuk antrean pengiriman");
        }
      },
      onError: (error) => showSnackbar(error.message, "error"),
    });

  const handleCopyLink = async (inviteUrl: string) => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showSnackbar("Tautan undangan disalin");
    } catch {
      showSnackbar("Gagal menyalin tautan undangan", "error");
    }
  };

  const handleConfirmRevoke = () => {
    if (!selectedInvitation) return;
    revoke.mutate(selectedInvitation.id, {
      onSuccess: () => {
        close();
        showSnackbar("Undangan dibatalkan");
      },
      onError: (error) => showSnackbar(error.message, "error"),
    });
  };

  return (
    <Box sx={styles.root}>
      <PageHeader title="Undangan keluarga" showBack />
      {mode !== "household" || role !== "owner" ? (
        <Alert severity="info">
          Undangan dapat dikelola oleh pemilik buku kas.
        </Alert>
      ) : (
        <>
          <Card sx={styles.card}>
            <Typography variant="h3">Undang anggota keluarga</Typography>
            <Typography variant="body2" color="text.secondary">
              Masukkan email Google anggota yang ingin bergabung.
            </Typography>
            <FormProvider {...form}>
              <Box
                component="form"
                sx={styles.form}
                onSubmit={form.handleSubmit(({ email }) => submit(email))}
              >
                <FormTextField<InvitationFormData>
                  name="email"
                  type="email"
                  label="Email Google"
                  required
                />
                <Button
                  type="submit"
                  variant="contained"
                  loading={queue.isPending}
                  fullWidth
                >
                  Undang anggota
                </Button>
              </Box>
            </FormProvider>
          </Card>
          <SectionHeader title="Riwayat undangan" />
          <LoadingContentGate
            isLoading={query.isPending && !query.data}
            skeleton={<HouseholdInvitationsSkeleton />}
            compact
            label="Memuat undangan..."
          >
            {query.isError ? (
              <Alert severity="error">Gagal memuat undangan.</Alert>
            ) : !query.data?.length ? (
              <Typography color="text.secondary">
                Belum ada undangan.
              </Typography>
            ) : (
              <Card sx={styles.card}>
                {query.data.map((invitation, index) => {
                  const expired = new Date(invitation.expiresAt) <= new Date();
                  const revoked = Boolean(invitation.revokedAt);
                  const active = !invitation.acceptedAt && !revoked && !expired;
                  const status = invitation.acceptedAt
                    ? "Bergabung"
                    : revoked
                      ? "Dibatalkan"
                      : expired
                        ? "Kedaluwarsa"
                        : invitation.deliveryStatus === "sent"
                          ? "Terkirim"
                          : invitation.deliveryStatus === "failed"
                            ? "Gagal"
                            : "Dalam antrean";
                  return (
                    <Box key={invitation.id} sx={styles.row}>
                      {index > 0 && <Divider />}
                      <Typography variant="body2Semibold" sx={styles.email}>
                        {invitation.email}
                      </Typography>
                      <Box sx={styles.actions}>
                        <StatusPill
                          label={status}
                          tone={
                            invitation.acceptedAt ||
                            (!revoked && invitation.deliveryStatus === "sent")
                              ? "success"
                              : !revoked &&
                                  (expired ||
                                    invitation.deliveryStatus === "failed")
                                ? "warning"
                                : "neutral"
                          }
                        />
                        <Box sx={styles.actionButtons}>
                          {active && invitation.inviteUrl && (
                            <Button
                              size="small"
                              variant="text"
                              startIcon={<Copy size={14} />}
                              onClick={() =>
                                void handleCopyLink(invitation.inviteUrl ?? "")
                              }
                            >
                              Salin tautan
                            </Button>
                          )}
                          {active && (
                            <Button
                              size="small"
                              variant="text"
                              color="error"
                              disabled={revoke.isPending}
                              onClick={() =>
                                open({
                                  [OVERLAY_PARAM.modal]:
                                    MODAL_NAME.confirmDelete,
                                  [OVERLAY_PARAM.id]: invitation.id,
                                })
                              }
                            >
                              Cabut
                            </Button>
                          )}
                          {!invitation.acceptedAt &&
                            (revoked ||
                              expired ||
                              invitation.deliveryStatus === "failed") && (
                              <Button
                                size="small"
                                variant="text"
                                disabled={queue.isPending}
                                onClick={() => submit(invitation.email)}
                              >
                                Kirim ulang
                              </Button>
                            )}
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Card>
            )}
          </LoadingContentGate>
          <DialogConfirm
            open={
              modal === MODAL_NAME.confirmDelete && Boolean(selectedInvitation)
            }
            title="Cabut undangan?"
            description={
              selectedInvitation
                ? `Tautan undangan untuk ${selectedInvitation.email} tidak akan bisa dipakai lagi.`
                : ""
            }
            confirmLabel="Ya, Cabut"
            cancelLabel="Batal"
            confirmColor="error"
            submitting={revoke.isPending}
            onClose={close}
            onConfirm={handleConfirmRevoke}
          />
        </>
      )}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 3, pb: 4 },
  card: { display: "flex", flexDirection: "column", gap: 3, p: 4 },
  form: { display: "flex", flexDirection: "column", gap: 2 },
  row: { display: "flex", flexDirection: "column", gap: 2 },
  email: { overflowWrap: "anywhere" },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    flexWrap: "wrap",
  },
  actionButtons: {
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
});
// #endregion
