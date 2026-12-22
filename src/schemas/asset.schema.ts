import { z } from "zod";

export const accountFormSchema = z.object({
  kind: z.enum(["bank", "ewallet", "investment", "cash", "other"]),
  name: z.string().min(2, "Nama akun minimal 2 karakter"),
  shortCode: z.string().min(2, "Kode singkat minimal 2 karakter").max(4),
  subtitle: z.string().trim().max(150, "Keterangan maksimal 150 karakter"),
  badgeColor: z
    .enum(["blue", "amber", "green", "pink", "purple", "rose", "neutral"])
    .optional(),
  balance: z.number().min(0, "Saldo awal tidak boleh negatif"),
  includeInNetWorth: z.boolean(),
});

export type AccountFormData = z.infer<typeof accountFormSchema>;

const transferAssetBaseSchema = z.object({
  fromAccountId: z.string().min(1, "Pilih rekening sumber"),
  toAccountId: z.string().min(1, "Pilih rekening tujuan"),
  amount: z.number().min(1_000, "Nominal transfer minimal Rp 1.000"),
  occurredAt: z.string().optional(),
  note: z.string().optional(),
});

const hasDistinctTransferAccounts = (data: {
  fromAccountId: string;
  toAccountId: string;
}) => data.fromAccountId !== data.toAccountId;

const distinctAccountsRefineParams = {
  message: "Rekening sumber dan tujuan tidak boleh sama",
  path: ["toAccountId"],
};

export const transferAssetSchema = transferAssetBaseSchema.refine(
  hasDistinctTransferAccounts,
  distinctAccountsRefineParams,
);

export type TransferAssetFormData = z.infer<typeof transferAssetSchema>;

export const transferAssetWithDateSchema = transferAssetBaseSchema
  .extend({
    occurredAt: z.string().min(1),
  })
  .refine(hasDistinctTransferAccounts, distinctAccountsRefineParams);

export type TransferAssetWithDateFormData = z.infer<
  typeof transferAssetWithDateSchema
>;

const debtFormBaseSchema = z.object({
  category: z.enum([
    "bank",
    "paylater",
    "credit_card",
    "kta",
    "other",
    "kpr",
    "vehicle",
  ]),
  name: z.string().trim().min(2, "Nama cicilan wajib diisi").max(100),
  monthlyInstallment: z
    .number()
    .int()
    .min(1_000, "Angsuran minimal Rp 1.000")
    .max(Math.floor(Number.MAX_SAFE_INTEGER / 360)),
  totalTenor: z.number().int().min(1, "Tenor minimal 1 bulan").max(360),
  paidTenor: z.number().int().min(0).max(360).optional(),
  dueDay: z
    .number()
    .int()
    .min(1, "Tanggal jatuh tempo minimal 1.")
    .max(31, "Tanggal jatuh tempo maksimal 31."),
  defaultAccountId: z.string().min(1, "Pilih rekening pembayaran"),
  autoSyncBudget: z.boolean(),
  currentPeriodPaid: z.boolean().optional(),
  firstDueMonth: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan mulai tagihan tidak valid.")
    .optional(),
});

export const debtFormSchema = debtFormBaseSchema.refine(
  (value) => (value.paidTenor ?? 0) < value.totalTenor,
  {
    path: ["paidTenor"],
    message: "Tenor terbayar harus kurang dari total tenor.",
  },
);

export const debtUpdateSchema = debtFormBaseSchema.refine(
  (value) => (value.paidTenor ?? 0) <= value.totalTenor,
  {
    path: ["paidTenor"],
    message: "Tenor terbayar tidak boleh melebihi total tenor.",
  },
);

export type DebtFormData = z.infer<typeof debtFormSchema>;

export const payDebtSchema = z.object({
  accountId: z.string().min(1, "Pilih rekening pembayaran"),
  cycleMode: z.enum(["next_cycle", "current_month"]),
  periodStart: z.iso.datetime().optional(),
});

export type PayDebtFormData = z.infer<typeof payDebtSchema>;
