import { z } from "zod";

export const budgetConfigureSchema = z.object({
  totalLimit: z.number().min(0, "Limit minimal Rp 0").optional(),
  operasional: z.number().min(0, "Budget minimal Rp 0"),
  cicilan: z.number().min(0, "Budget minimal Rp 0"),
  pendidikan: z.number().min(0, "Budget minimal Rp 0"),
  saving: z.number().min(0, "Budget minimal Rp 0"),
});

export type BudgetConfigureFormData = z.infer<typeof budgetConfigureSchema>;

export const plannerFormSchema = z.object({
  name: z.string().min(2, "Nama target minimal 2 karakter"),
  description: z.string().min(2, "Deskripsi singkat wajib diisi"),
  iconKey: z.enum(["plane", "tent", "car", "education", "sparkles"]),
  targetAmount: z.number().min(100_000, "Target dana minimal Rp 100.000"),
  monthsRemaining: z.number().min(1, "Minimal 1 bulan").max(120),
  targetMonthLabel: z.string().min(2, "Estimasi bulan wajib diisi"),
  note: z.string().optional(),
});

export type PlannerFormData = z.infer<typeof plannerFormSchema>;

export const plannerDepositSchema = z.object({
  amount: z.number().min(10_000, "Setoran minimal Rp 10.000"),
  sourceAccountId: z.string().min(1, "Pilih rekening sumber"),
  targetAccountId: z.string().min(1, "Pilih rekening tujuan saving"),
});

export type PlannerDepositFormData = z.infer<typeof plannerDepositSchema>;

export const plannerUseSchema = z.object({
  amount: z.number().min(100, "Nominal minimal Rp 100"),
  accountId: z.string().min(1, "Pilih rekening pembayar"),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan"]),
  subCategory: z
    .string()
    .trim()
    .min(1, "Pilih sub-kategori")
    .max(100, "Sub-kategori maksimal 100 karakter"),
  occurredAt: z.string().min(1, "Tanggal wajib diisi"),
  note: z.string().trim().max(160, "Catatan maksimal 160 karakter").optional(),
  archiveAfterUse: z.boolean().optional(),
});

export type PlannerUseFormData = z.infer<typeof plannerUseSchema>;
