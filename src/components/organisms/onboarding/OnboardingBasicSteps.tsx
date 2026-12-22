"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { ChartPie, ShieldCheck, Wallet } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { FormTextField } from "@/components/molecules/FormTextField";
import {
  type OnboardingAsset,
  type OnboardingCommand,
  type OnboardingFinish,
  type OnboardingIncome,
  onboardingAssetSchema,
  onboardingFinishSchema,
  onboardingIncomeSchema,
  onboardingInviteSchema,
} from "@/schemas/onboarding.schema";
import { sizeTokens } from "@/theme";
import type { OnboardingProgress } from "@/types/onboarding";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { OnboardingStepLayout } from "./OnboardingStepLayout";
// #endregion

// #region INTERFACE
export interface OnboardingPanelProps {
  progress: OnboardingProgress;
  busy: boolean;
  error?: string;
  onCommand: (command: OnboardingCommand) => void;
}
// #endregion

// #region MAIN RENDER
const stepFormId = "onboarding-setup-form";

export function OnboardingIntroduction({
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  return (
    <OnboardingStepLayout
      step="introduction"
      title="Siapkan buku kas keluargamu"
      description="Atur kebutuhan dasar dalam beberapa langkah. Kamu bisa mengubah pilihan ini nanti."
      primary="Mulai"
      onContinue={() => onCommand({ action: "start" })}
      busy={busy}
      error={error}
      showSignOut
    >
      {[
        {
          Icon: ChartPie,
          title: "Atur budget bulanan",
          description: "Bagi pendapatan ke empat pos.",
        },
        {
          Icon: Wallet,
          title: "Catat aset dan pengeluaran",
          description: "Mulai dari aset yang sering dipakai.",
        },
        {
          Icon: ShieldCheck,
          title: "Kelola bersama keluarga",
          description: "Siapkan undangan saat kamu siap.",
        },
      ].map(({ Icon, title, description }) => (
        <Card key={title} sx={styles.feature}>
          <Icon size={sizeTokens.iconSize} color="currentColor" />
          <Box>
            <Typography variant="subtitle2">{title}</Typography>
            <Typography variant="body2" color="textSecondary">
              {description}
            </Typography>
          </Box>
        </Card>
      ))}
    </OnboardingStepLayout>
  );
}

export function OnboardingIncomePanel({
  progress,
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  const form = useForm<OnboardingIncome>({
    resolver: zodResolver(onboardingIncomeSchema),
    defaultValues: { monthlyIncome: progress.draft.income ?? 0 },
  });
  const back = () => {
    const parsed = onboardingIncomeSchema.safeParse(form.getValues());
    onCommand({
      action: "back",
      edited: parsed.success
        ? { kind: "income", values: parsed.data }
        : undefined,
    });
  };

  return (
    <OnboardingStepLayout
      step="income"
      title="Berapa pendapatanmu per bulan?"
      description="Isi perkiraan pendapatan yang dipakai untuk kebutuhan buku kas ini."
      primary="Lihat rekomendasi"
      formId={stepFormId}
      secondary={{
        label: "Lewati",
        onClick: () => onCommand({ action: "skip" }),
      }}
      onBack={back}
      busy={busy}
      error={error}
    >
      <FormProvider {...form}>
        <Box
          component="form"
          id={stepFormId}
          noValidate
          onSubmit={form.handleSubmit((values) =>
            onCommand({ action: "save", edited: { kind: "income", values } }),
          )}
        >
          <FormTextField<OnboardingIncome>
            name="monthlyIncome"
            label="Perkiraan pendapatan bulanan"
            prefixText="Rp"
            formatCurrency
          />
        </Box>
      </FormProvider>
      <Alert severity="info" icon={false}>
        Nominal ini dipakai untuk rekomendasi budget.
      </Alert>
    </OnboardingStepLayout>
  );
}

export function OnboardingAssetPanel({
  progress,
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  const form = useForm<OnboardingAsset>({
    resolver: zodResolver(onboardingAssetSchema),
    defaultValues: progress.draft.asset
      ? {
          name: progress.draft.asset.name,
          balance: progress.draft.asset.balance,
        }
      : { name: "", balance: 0 },
  });
  const back = () => {
    const parsed = onboardingAssetSchema.safeParse(form.getValues());
    onCommand({
      action: "back",
      edited: parsed.success
        ? { kind: "primary_asset", values: parsed.data }
        : undefined,
    });
  };

  return (
    <OnboardingStepLayout
      step="primary_asset"
      title="Aset mana yang paling sering kamu pakai?"
      description="Mulai dari rekening bank, e-wallet, atau uang tunai yang biasa kamu gunakan."
      primary="Lanjut"
      formId={stepFormId}
      onBack={back}
      busy={busy}
      error={error}
    >
      <FormProvider {...form}>
        <Box
          component="form"
          id={stepFormId}
          sx={styles.form}
          noValidate
          onSubmit={form.handleSubmit((values) =>
            onCommand({
              action: "save",
              edited: { kind: "primary_asset", values },
            }),
          )}
        >
          <FormTextField<OnboardingAsset>
            name="name"
            label="Nama aset"
            placeholder="Contoh BNI atau Tunai"
          />
          <FormTextField<OnboardingAsset>
            name="balance"
            label="Saldo saat ini"
            prefixText="Rp"
            formatCurrency
          />
        </Box>
      </FormProvider>
      <Alert severity="info" icon={false}>
        Gunakan saldo hari ini. Kamu bisa mulai dari Rp0.
      </Alert>
    </OnboardingStepLayout>
  );
}

export function OnboardingInvitePanel({
  progress,
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  const form = useForm<OnboardingFinish>({
    resolver: zodResolver(onboardingFinishSchema),
    defaultValues: { email: progress.draft.invite?.email ?? "" },
  });
  const email = useWatch({ control: form.control, name: "email" });
  const back = () => {
    const parsed = onboardingInviteSchema.safeParse(form.getValues());
    onCommand({
      action: "back",
      edited: parsed.success
        ? { kind: "invite", values: parsed.data }
        : undefined,
    });
  };

  return (
    <OnboardingStepLayout
      step="invite"
      title="Ajak keluarga?"
      description="Undang anggota keluarga untuk mengelola buku kas bersama. Kamu juga bisa mengundang mereka nanti."
      primary={email.trim() ? "Selesai & undang" : "Nanti saja"}
      formId={stepFormId}
      onBack={back}
      busy={busy}
      error={error}
    >
      <FormProvider {...form}>
        <Box
          component="form"
          id={stepFormId}
          noValidate
          onSubmit={form.handleSubmit((values) =>
            onCommand({ action: "complete", values }),
          )}
        >
          <FormTextField<OnboardingFinish>
            name="email"
            label="Email anggota (opsional)"
            type="email"
            placeholder="keluarga@contoh.com"
          />
        </Box>
      </FormProvider>
    </OnboardingStepLayout>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  feature: {
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    alignItems: "center",
    gap: 3,
    p: 4,
  },
  form: { display: "grid", gap: 4 },
});
// #endregion
