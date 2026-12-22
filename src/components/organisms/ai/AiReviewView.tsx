"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type FieldErrors,
  FormProvider,
  useFieldArray,
  useForm,
} from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { PageHeader } from "@/components/molecules/PageHeader";
import { AiDraftEditorCard } from "@/components/organisms/ai/AiDraftEditorCard";
import { CATEGORY_GROUPS } from "@/constants/categories";
import {
  GLOBAL_SHEET,
  OVERLAY_PARAM,
  QUICK_INPUT_MODE,
} from "@/constants/overlays";
import { PATH } from "@/constants/paths";
import { INPUT_SOURCE_LABEL } from "@/constants/transactions";
import { useBatchCreateAiTransactions } from "@/hooks/queries/useTransactionMutations";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  clearAiReviewResult,
  getAiReviewResult,
  setAiReviewResult,
} from "@/lib/aiReviewStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { type AiReviewFormData, aiReviewFormSchema } from "@/schemas/ai.schema";
import { radiusTokens } from "@/theme";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const AiReviewView = () => {
  const { cacheScope } = useAppWorkspace();
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const { data: accounts = [] } = useAccountsQuery();
  const batchMutation = useBatchCreateAiTransactions();

  const form = useForm<AiReviewFormData>({
    resolver: zodResolver(aiReviewFormSchema),
    defaultValues: { drafts: [] },
  });
  const { remove } = useFieldArray({
    control: form.control,
    name: "drafts",
    keyName: "fieldKey",
  });
  const drafts = form.watch("drafts");
  const [activeId, setActiveId] = useState<string>("");
  const [transcript, setTranscript] = useState<string>("");
  const [isDemoResult, setIsDemoResult] = useState(false);

  useEffect(() => {
    const stored = getAiReviewResult(cacheScope);
    form.reset({ drafts: stored?.drafts ?? [] });
    setActiveId(stored?.drafts[0]?.id ?? "");
    setTranscript(stored?.transcript ?? "");
    setIsDemoResult(stored?.engine === "smart-local");
    if (!stored) return;
    const subscription = form.watch(() => {
      if (getAiReviewResult(cacheScope)) {
        setAiReviewResult(
          { ...stored, drafts: form.getValues("drafts") },
          cacheScope,
        );
      }
    });
    return () => subscription.unsubscribe();
  }, [cacheScope, form]);

  const activeIndex = drafts.findIndex((item) => item.id === activeId);
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeDraft = drafts[resolvedIndex] ?? null;

  const removeDraft = (index: number) => {
    const removedId = drafts[index]?.id;
    const remaining = drafts.filter((_, idx) => idx !== index);
    remove(index);
    if (removedId === activeId) {
      setActiveId(remaining[0]?.id ?? "");
    }
  };

  const handleSaveAll = async (values: AiReviewFormData) => {
    try {
      await batchMutation.mutateAsync(values.drafts);
      clearAiReviewResult();
      showSnackbar(
        `${values.drafts.length} transaksi AI berhasil disimpan ke cashflow`,
        "success",
      );
      router.replace(PATH.transactions);
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal menyimpan transaksi AI",
        "error",
      );
    }
  };

  const handleInvalidSubmit = (errors: FieldErrors<AiReviewFormData>) => {
    if (Array.isArray(errors.drafts)) {
      const badIndex = errors.drafts.findIndex(Boolean);
      if (badIndex >= 0 && drafts[badIndex]) {
        setActiveId(drafts[badIndex].id);
      }
    }
    showSnackbar("Periksa kembali kolom draft yang belum valid", "error");
  };

  const handleRepeat = () => {
    clearAiReviewResult();
    const targetMode =
      activeDraft?.source === "scan_ai"
        ? QUICK_INPUT_MODE.scan
        : QUICK_INPUT_MODE.voice;
    router.push(
      `${PATH.home}?${OVERLAY_PARAM.sheet}=${GLOBAL_SHEET.quickInput}&${OVERLAY_PARAM.mode}=${targetMode}`,
    );
  };

  return (
    <FormProvider {...form}>
      <Box
        component="form"
        onSubmit={form.handleSubmit(handleSaveAll, handleInvalidSubmit)}
        sx={styles.root}
      >
        <PageHeader
          title="Konfirmasi AI"
          showBack
          rightSlot={
            <StatusPill
              label={`${drafts.length} Transaksi Terdeteksi`}
              tone="ai"
            />
          }
        />

        {drafts.length === 0 && (
          <Card sx={styles.emptyCard}>
            <Typography variant="body2" color="text.secondary">
              Tidak ada draft transaksi tersisa untuk dikonfirmasi.
            </Typography>
            <Button
              type="button"
              variant="contained"
              color="primary"
              onClick={handleRepeat}
            >
              Catat Ulang dengan Kasin.ID
            </Button>
          </Card>
        )}

        {transcript && (
          <Card sx={styles.transcriptCard}>
            <Typography variant="labelSemibold">Transkrip</Typography>
            <Typography variant="body2">{transcript}</Typography>
          </Card>
        )}
        {isDemoResult && drafts.length > 0 && (
          <Alert severity="info">Data contoh demo.</Alert>
        )}
        {activeDraft && (
          <AiDraftEditorCard
            index={resolvedIndex}
            accounts={accounts}
            onRemove={removeDraft}
          />
        )}

        {drafts.map((draft, idx) => {
          if (idx === resolvedIndex) return null;
          const accountName =
            accounts.find((acc) => acc.id === draft.accountId)?.name ??
            draft.accountId;

          return (
            <Card key={draft.id} sx={styles.collapsedCard}>
              <Box sx={styles.collapsedInfo}>
                <Typography variant="body2Semibold">
                  {draft.title} ({CATEGORY_GROUPS[draft.categoryGroup].label})
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {accountName} · {INPUT_SOURCE_LABEL[draft.source]} ·{" "}
                  {draft.displayDate}
                </Typography>
              </Box>

              <Box sx={styles.collapsedActions}>
                <Typography
                  variant="labelSemibold"
                  color={
                    draft.type === "income"
                      ? "success"
                      : draft.type === "transfer"
                        ? "info"
                        : "error"
                  }
                >
                  {formatRupiah(draft.amount)}
                </Typography>
                <Button
                  type="button"
                  variant="outlined"
                  color="primary"
                  size="small"
                  onClick={() => setActiveId(draft.id)}
                >
                  Ubah
                </Button>
                <IconButton
                  type="button"
                  aria-label={`Hapus ${draft.title}`}
                  size="small"
                  color="error"
                  onClick={() => removeDraft(idx)}
                  sx={styles.trashBtn}
                >
                  <Trash2 size={14} />
                </IconButton>
              </Box>
            </Card>
          );
        })}

        <AiCalloutBanner icon={<ShieldCheck size={18} />}>
          <Typography variant="caption" color="brand.aiText">
            Periksa kategori &amp; rekening sebelum simpan.
          </Typography>
        </AiCalloutBanner>

        {batchMutation.isError && (
          <Alert severity="error">
            {batchMutation.error instanceof Error
              ? batchMutation.error.message
              : "Gagal menyimpan transaksi"}
          </Alert>
        )}

        <Box sx={styles.footerActions}>
          <Button
            type="button"
            variant="outlined"
            color="primary"
            size="large"
            onClick={handleRepeat}
            disabled={batchMutation.isPending}
            sx={styles.repeatBtn}
          >
            Ulangi
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={drafts.length === 0 || batchMutation.isPending}
          >
            {batchMutation.isPending
              ? "Menyimpan..."
              : `Simpan ${drafts.length} Transaksi`}
          </Button>
        </Box>
      </Box>
    </FormProvider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  transcriptCard: { p: 3, display: "flex", flexDirection: "column", gap: 1 },
  emptyCard: {
    p: 4,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  trashBtn: {
    border: 1,
    borderColor: "error.light",
    bgcolor: "error.light",
    borderRadius: `${radiusTokens.sm}px`,
  },
  collapsedCard: {
    p: 3,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  collapsedInfo: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
    minWidth: 0,
  },
  collapsedActions: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    flexShrink: 0,
  },
  safetyBanner: {
    p: 3,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "brand.aiBg",
    border: 1,
    borderColor: "brand.aiBorder",
    color: "brand.aiPurple",
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  footerActions: {
    mt: "auto",
    position: "sticky",
    bottom: 0,
    mx: -4,
    px: 4,
    pt: 3,
    pb: 4,
    bgcolor: "background.paper",
    borderTop: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2,
    zIndex: 15,
  },
  repeatBtn: {
    borderRadius: `${radiusTokens.pill}px`,
    px: 3,
    flexShrink: 0,
  },
});
// #endregion
