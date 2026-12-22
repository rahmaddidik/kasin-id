import { z } from "zod";

export const transactionEditSchema = z.object({
  title: z.string().min(1, "Judul transaksi wajib diisi"),
  amount: z.number().min(1, "Nominal harus lebih dari Rp 0"),
  type: z.enum(["expense", "income", "transfer"]),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
  subCategory: z.string().min(1, "Sub-kategori wajib dipilih"),
  accountId: z.string().min(1, "Rekening sumber wajib dipilih"),
  occurredAt: z.string().min(1, "Tanggal wajib diisi"),
  note: z.string().optional(),
});

export type TransactionEditFormData = z.infer<typeof transactionEditSchema>;

export const transactionFilterSchema = z.object({
  type: z.enum(["all", "expense", "income", "transfer"]),
  accountId: z.string().min(1),
  source: z.enum(["all", "voice_ai", "scan_ai", "manual", "autodebit"]),
});

export type TransactionFilterFormData = z.infer<typeof transactionFilterSchema>;

export const quickManualExpenseSchema = z.object({
  amount: z.number().min(100, "Nominal minimal Rp 100"),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
  subCategory: z.string().min(1, "Pilih sub-kategori"),
  accountId: z.string().min(1, "Pilih rekening sumber"),
  note: z.string().trim().optional(),
  occurredAt: z.string().min(1, "Pilih tanggal transaksi"),
});

export type QuickManualExpenseFormData = z.infer<
  typeof quickManualExpenseSchema
>;

export const quickManualIncomeSchema = z.object({
  amount: z.number().min(100, "Nominal minimal Rp 100"),
  subCategory: z.string().min(1, "Pilih sumber pemasukan"),
  accountId: z.string().min(1, "Pilih rekening tujuan"),
  note: z.string().trim().optional(),
  occurredAt: z.string().min(1, "Pilih tanggal pemasukan"),
});

export type QuickManualIncomeFormData = z.infer<typeof quickManualIncomeSchema>;

export const manualTransactionCreateSchema = z.object({
  type: z.enum(["expense", "income"]),
  amount: z.number().int().min(100, "Nominal minimal Rp 100"),
  categoryGroup: z.enum(["operasional", "cicilan", "pendidikan", "saving"]),
  subCategory: z.string().trim().min(1, "Sub-kategori wajib dipilih").max(100),
  accountId: z.string().uuid("Rekening tidak valid"),
  occurredAt: z.string().min(1, "Tanggal wajib diisi"),
  note: z.string().trim().max(500).optional(),
});

export type ManualTransactionCreateInput = z.infer<
  typeof manualTransactionCreateSchema
>;
