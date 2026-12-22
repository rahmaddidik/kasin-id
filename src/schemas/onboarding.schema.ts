import { z } from "zod";
import { ONBOARDING_STEPS } from "@/constants/onboarding";

const rupiahSchema = z.number().int().min(0).max(999_999_999_999);

export const onboardingStepSchema = z.enum(ONBOARDING_STEPS);

export const onboardingIncomeSchema = z.object({
  monthlyIncome: rupiahSchema.min(1, "Masukkan perkiraan pendapatan"),
});

export const onboardingBudgetSchema = z.object({
  operasional: rupiahSchema,
  cicilan: rupiahSchema,
  pendidikan: rupiahSchema,
  saving: rupiahSchema,
});

export const onboardingAssetSchema = z.object({
  name: z.string().trim().min(1, "Masukkan nama aset").max(100),
  balance: rupiahSchema,
});

export const onboardingExpenseSchema = z.object({
  amount: rupiahSchema.min(1, "Masukkan nominal pengeluaran"),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan"]),
  date: z.iso.date("Pilih tanggal transaksi"),
  title: z.string().trim().max(200),
  includedInBalance: z.boolean(),
});

export const onboardingInviteSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email("Masukkan email yang valid")),
});

export const onboardingFinishSchema = z.object({
  email: z
    .string()
    .trim()
    .pipe(
      z.union(
        [z.literal(""), onboardingInviteSchema.shape.email],
        "Masukkan email yang valid",
      ),
    ),
});

export const onboardingDraftSchema = z.object({
  income: rupiahSchema.nullable().optional(),
  budget: z
    .object({
      limits: onboardingBudgetSchema,
      source: z.enum(["suggested", "manual"]),
      reviewedAt: z.iso.datetime().optional(),
    })
    .nullable()
    .optional(),
  asset: onboardingAssetSchema
    .extend({ reportedAt: z.iso.datetime() })
    .optional(),
  expense: onboardingExpenseSchema.nullable().optional(),
  invite: onboardingInviteSchema.nullable().optional(),
});

const saveStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("income"), values: onboardingIncomeSchema }),
  z.object({ kind: z.literal("budget"), values: onboardingBudgetSchema }),
  z.object({ kind: z.literal("primary_asset"), values: onboardingAssetSchema }),
  z.object({
    kind: z.literal("first_expense"),
    values: onboardingExpenseSchema,
  }),
  z.object({ kind: z.literal("invite"), values: onboardingInviteSchema }),
]);

export const onboardingCommandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("complete"), values: onboardingFinishSchema }),
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("skip") }),
  z.object({ action: z.literal("recommend") }),
  z.object({ action: z.literal("back"), edited: saveStepSchema.optional() }),
  z.object({ action: z.literal("save"), edited: saveStepSchema }),
]);

export const onboardingRequestSchema = z.object({
  householdId: z.uuid(),
  revision: z.number().int().min(0).max(2_147_483_646),
  command: onboardingCommandSchema,
});

export type OnboardingStep = z.infer<typeof onboardingStepSchema>;
export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;
export type OnboardingIncome = z.infer<typeof onboardingIncomeSchema>;
export type OnboardingBudget = z.infer<typeof onboardingBudgetSchema>;
export type OnboardingAsset = z.infer<typeof onboardingAssetSchema>;
export type OnboardingExpense = z.infer<typeof onboardingExpenseSchema>;
export type OnboardingInvite = z.infer<typeof onboardingInviteSchema>;
export type OnboardingFinish = z.infer<typeof onboardingFinishSchema>;
export type OnboardingCommand = z.infer<typeof onboardingCommandSchema>;
export type OnboardingRequest = z.infer<typeof onboardingRequestSchema>;
