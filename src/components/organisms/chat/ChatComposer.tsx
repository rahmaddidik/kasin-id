"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import {
  ArrowUp,
  ShieldCheck,
  Sparkles,
  Square,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { FormTextField } from "@/components/molecules/FormTextField";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type ChatRoom,
  type MessageForm,
  messageFormSchema,
  type SendMessage,
} from "@/schemas/chat.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import { createClientUuid } from "@/utils/clientUuid";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface ChatComposerProps {
  family: boolean;
  reply?: ChatRoom["messages"][number];
  onCancelReply: () => void;
  onSend: (input: SendMessage) => Promise<unknown>;
  onStop?: () => void;
  sending: boolean;
  aiDisabled?: boolean;
}
// #endregion

// #region MAIN RENDER
export function ChatComposer({
  family,
  reply,
  onCancelReply,
  onSend,
  onStop,
  sending,
  aiDisabled = false,
}: ChatComposerProps) {
  const form = useForm<MessageForm>({
    resolver: zodResolver(messageFormSchema),
    defaultValues: { body: "" },
  });
  const { showSnackbar } = useSnackbar();
  const [askAi, setAskAi] = useState(false);
  const pending = useRef<SendMessage | null>(null);
  const inFlight = useRef(false);
  const privateLocked = !family && aiDisabled;
  const replyingToAi = reply?.role === "assistant";
  const replyId = reply?.id;
  const setFocus = form.setFocus;

  useEffect(() => {
    if (!replyId) return;
    setFocus("body");
  }, [replyId, setFocus]);

  const submit = form.handleSubmit(async ({ body }) => {
    if (sending || inFlight.current || privateLocked) return;
    inFlight.current = true;
    const previous = pending.current;
    const useAiToggle = family && askAi && !aiDisabled;
    const id =
      previous?.body === body &&
      previous.replyToId === reply?.id &&
      previous.askAi === (useAiToggle || undefined)
        ? previous.id
        : createClientUuid();
    const input: SendMessage = {
      id,
      body,
      replyToId: reply?.id,
      askAi: useAiToggle || undefined,
    };
    pending.current = input;
    try {
      await onSend(input);
      pending.current = null;
      form.reset();
      onCancelReply();
    } catch (error) {
      const status =
        typeof error === "object" && error !== null && "status" in error
          ? (error as { status?: number }).status
          : undefined;
      const message =
        status !== undefined &&
        status >= 400 &&
        status < 500 &&
        error instanceof Error &&
        error.message
          ? error.message
          : "Pesan belum terkirim. Coba kirim lagi.";
      showSnackbar(message, "error");
    } finally {
      inFlight.current = false;
    }
  });

  const VisibilityIcon = family ? Wallet : ShieldCheck;
  const placeholder = family
    ? askAi || replyingToAi
      ? "Tanya Kasin AI…"
      : aiDisabled
        ? "Kirim pesan ke keluarga"
        : "Ketik pesan atau @AI…"
    : aiDisabled
      ? "Kuota AI hari ini habis"
      : "Tanya apa saja soal keuangan keluarga…";

  return (
    <FormProvider {...form}>
      <Box component="form" onSubmit={submit} sx={styles.root}>
        <Box sx={styles.topRow}>
          <Box sx={styles.visibility}>
            <VisibilityIcon size={sizeTokens.iconSizeSmall} />
            <Typography variant="caption" color="text.secondary">
              {family
                ? "Terlihat oleh semua anggota buku kas"
                : "Hanya kamu yang melihat chat ini"}
            </Typography>
          </Box>
          {family && (
            <ChoiceChip
              label="Tanya AI"
              size="small"
              tone="ai"
              selected={askAi && !aiDisabled}
              disabled={aiDisabled || sending}
              icon={<Sparkles size={sizeTokens.iconSizeSmall} />}
              onClick={() => setAskAi((prev) => !prev)}
            />
          )}
        </Box>
        {reply && (
          <Box sx={styles.row}>
            <Box
              sx={[
                styles.replyContent,
                replyingToAi ? styles.replyAccentAi : styles.replyAccentPrimary,
              ]}
            >
              <Typography variant="body2Semibold" noWrap>
                {family && replyingToAi
                  ? "Balas Kasin AI · memakai kuota AI"
                  : `Balas ${reply.author}`}
              </Typography>
              <Typography variant="caption" noWrap color="text.secondary">
                {reply.body}
              </Typography>
            </Box>
            <IconButton
              aria-label="Batalkan balasan"
              onClick={onCancelReply}
              disabled={sending}
              sx={styles.action}
            >
              <X size={sizeTokens.iconSize} />
            </IconButton>
          </Box>
        )}
        <ComposerField>
          <FormTextField<MessageForm>
            name="body"
            label="Pesan"
            hideLabel
            multiline
            minRows={1}
            maxRows={4}
            placeholder={placeholder}
            disabled={sending || privateLocked}
            endAdornment={
              sending && onStop ? (
                <StopButton
                  type="button"
                  color="secondary"
                  aria-label="Hentikan jawaban AI"
                  onClick={onStop}
                  sx={styles.action}
                >
                  <Square size={sizeTokens.iconSizeSmall} />
                </StopButton>
              ) : (
                <SendButton
                  type="submit"
                  color="secondary"
                  aria-label="Kirim pesan"
                  disabled={sending || privateLocked}
                  sx={styles.action}
                >
                  <ArrowUp size={sizeTokens.sendIconSize} />
                </SendButton>
              )
            }
          />
        </ComposerField>
      </Box>
    </FormProvider>
  );
}
// #endregion

// #region STYLES
const ComposerField = styled(Box)(({ theme }) => ({
  "& .MuiOutlinedInput-root.MuiInputBase-multiline": {
    borderRadius: radiusTokens.chatComposer,
    padding: theme.spacing(1.25, 1, 1.25, 4),
    minHeight: sizeTokens.chatComposerHeight,
    "& .MuiInputAdornment-positionEnd": {
      alignSelf: "flex-end",
      maxHeight: "none",
    },
    "& .MuiOutlinedInput-input": {
      ...theme.typography.body2,
      marginBlock: theme.spacing(2),
      padding: 0,
      "&::placeholder": { color: theme.palette.text.secondary },
    },
  },
}));

const SendButton = styled(IconButton)(({ theme }) => ({
  backgroundColor: theme.palette.secondary.dark,
  color: theme.palette.secondary.contrastText,
  "&:hover": { backgroundColor: theme.palette.secondary.main },
  "&.Mui-disabled": {
    backgroundColor: theme.palette.action.disabledBackground,
  },
}));

const StopButton = styled(IconButton)(({ theme }) => ({
  backgroundColor: theme.palette.brand.aiBg,
  color: theme.palette.brand.aiText,
  border: `1px solid ${theme.palette.brand.aiBorder}`,
  "&:hover": { backgroundColor: theme.palette.action.hover },
}));

const styles = generateSxStyle({
  root: { display: "flex", flexDirection: "column", gap: 2, pb: 4 },
  topRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    flexWrap: "wrap",
  },
  visibility: { display: "flex", alignItems: "center", gap: 2 },
  row: { display: "flex", alignItems: "center", gap: 2 },
  replyContent: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    pl: 2.5,
    py: 0.5,
    borderLeft: "3px solid",
  },
  replyAccentPrimary: { borderColor: "primary.main" },
  replyAccentAi: { borderColor: "secondary.main" },
  action: {
    height: sizeTokens.touchTargetMin,
    width: sizeTokens.touchTargetMin,
  },
});
// #endregion
