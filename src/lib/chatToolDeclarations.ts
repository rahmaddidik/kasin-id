import { type FunctionDeclaration, Type } from "@google/genai";
import { z } from "zod";
import { CHAT_ALLOWED_ROUTES } from "@/constants/chat";
import type { ChatMessageLink } from "@/schemas/chat.schema";

export const CHAT_TOOL_STATUS_LABELS: Record<string, string> = {
  get_household_overview: "Memeriksa ringkasan buku kas",
  search_transactions: "Mencari riwayat transaksi",
  get_monthly_budget: "Memeriksa budget periode ini",
  get_planner_overview: "Memeriksa target tabungan",
  get_debt_overview: "Memeriksa jadwal cicilan",
  get_asset_overview: "Memeriksa saldo rekening & aset",
  get_analytics_report: "Menganalisis tren arus kas",
  run_financial_simulation: "Menghitung simulasi keuangan",
  get_app_guide: "Membaca panduan fitur Kasin.ID",
  prepare_create_transaction_draft: "Menyiapkan draf transaksi",
  prepare_update_transaction_draft: "Menyiapkan perubahan transaksi",
  prepare_delete_transaction_draft: "Menyiapkan draf hapus transaksi",
};

export const CHAT_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "get_household_overview",
    description:
      "Membaca ringkasan buku kas aktif (pemasukan, pengeluaran, net cashflow, total aset, kategori budget, dan transaksi terbaru).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          enum: ["day", "week", "month", "year"],
        },
      },
    },
  },
  {
    name: "search_transactions",
    description:
      "Mencari transaksi berdasarkan periode, tanggal, jenis, kategori, nama rekening, atau kata kunci. Menghasilkan 10 item per halaman, total seluruh kecocokan, dan subCategoryBreakdown (total nominal & jumlah transaksi per sub-kategori untuk seluruh transaksi yang cocok).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          enum: ["day", "week", "month", "previous_month", "year"],
        },
        fromDate: { type: Type.STRING },
        toDate: { type: Type.STRING },
        type: { type: Type.STRING, enum: ["income", "expense", "transfer"] },
        categoryGroup: {
          type: Type.STRING,
          enum: ["operasional", "cicilan", "pendidikan", "saving"],
        },
        accountName: { type: Type.STRING },
        search: { type: Type.STRING },
        page: { type: Type.INTEGER },
      },
    },
  },
  {
    name: "get_monthly_budget",
    description:
      "Membaca limit, pemakaian, sisa budget per kategori (Operasional, Cicilan, Pendidikan, Saving), rentang tanggal cut-off, dan sisa hari periode.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        monthsBack: { type: Type.INTEGER },
      },
    },
  },
  {
    name: "get_planner_overview",
    description:
      "Membaca daftar target tabungan (Planner), progres terkumpul, kekurangan, dan estimasi setoran bulanan.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_debt_overview",
    description:
      "Membaca daftar hutang & cicilan aktif, sisa pokok, sisa tenor, rasio cicilan terhadap pemasukan (DTI), dan jatuh tempo terdekat.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_asset_overview",
    description:
      "Membaca daftar rekening aktif, saldo masing-masing rekening, dan total kekayaan bersih (net worth).",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_analytics_report",
    description:
      "Membaca laporan tren arus kas dan perbandingan antarperiode (harian, mingguan, bulanan, tahunan), termasuk rata-rata hingga 3 periode.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          enum: ["day", "week", "month", "year"],
        },
        offset: { type: Type.INTEGER },
        periodsCount: { type: Type.INTEGER },
      },
      required: ["period"],
    },
  },
  {
    name: "run_financial_simulation",
    description:
      "Menjalankan simulasi perhitungan keuangan (tanpa mengubah data) untuk target tabungan, perubahan budget, penghematan, atau perbandingan dana darurat vs cicilan.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        scenario: {
          type: Type.STRING,
          enum: [
            "savings_goal",
            "budget_change",
            "expense_reduction",
            "debt_vs_emergency",
            "monthly_surplus",
          ],
        },
        targetAmount: { type: Type.NUMBER },
        currentSaved: { type: Type.NUMBER },
        months: { type: Type.INTEGER },
        monthlyIncome: { type: Type.NUMBER },
        monthlyExpense: { type: Type.NUMBER },
        monthlySurplus: { type: Type.NUMBER },
        currentBudgetLimit: { type: Type.NUMBER },
        proposedBudgetLimit: { type: Type.NUMBER },
        currentSpent: { type: Type.NUMBER },
        reductionPercent: { type: Type.NUMBER },
        monthlyInstallment: { type: Type.NUMBER },
        extraMonthlyCash: { type: Type.NUMBER },
        debtRemaining: { type: Type.NUMBER },
        emergencyFundTarget: { type: Type.NUMBER },
        emergencyFundCurrent: { type: Type.NUMBER },
      },
      required: ["scenario"],
    },
  },
  {
    name: "get_app_guide",
    description:
      "Membaca panduan resmi cara kerja fitur Kasin.ID (saldo vs arus kas, cut-off periode, budget, planner, cicilan, rekening, quick input, mode privasi, hak akses anggota, batas chat).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
      },
    },
  },
  {
    name: "prepare_create_transaction_draft",
    description:
      "Menyiapkan draf catatan transaksi baru (pengeluaran atau pemasukan) untuk ditinjau pengguna. Jangan pernah mengarang rekening jika pengguna belum menyebutkannya; kosongkan accountName agar server meminta pilihan rekening.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, enum: ["expense", "income"] },
        amount: { type: Type.NUMBER },
        categoryGroup: {
          type: Type.STRING,
          enum: ["operasional", "cicilan", "pendidikan", "saving"],
        },
        subCategory: { type: Type.STRING },
        accountName: { type: Type.STRING },
        accountId: { type: Type.STRING },
        occurredDate: { type: Type.STRING },
        occurredTime: { type: Type.STRING },
        note: { type: Type.STRING },
      },
      required: ["type", "amount"],
    },
  },
  {
    name: "prepare_update_transaction_draft",
    description:
      "Menyiapkan draf perubahan satu transaksi yang sudah ada untuk ditinjau pengguna. Selalu panggil search_transactions terlebih dahulu untuk mendapatkan transactionId yang tepat.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        transactionId: { type: Type.STRING },
        title: { type: Type.STRING },
        amount: { type: Type.NUMBER },
        type: { type: Type.STRING, enum: ["expense", "income", "transfer"] },
        categoryGroup: {
          type: Type.STRING,
          enum: ["operasional", "cicilan", "pendidikan", "saving"],
        },
        subCategory: { type: Type.STRING },
        accountName: { type: Type.STRING },
        accountId: { type: Type.STRING },
        occurredDate: { type: Type.STRING },
        occurredTime: { type: Type.STRING },
        note: { type: Type.STRING },
      },
      required: ["transactionId"],
    },
  },
  {
    name: "prepare_delete_transaction_draft",
    description:
      "Menyiapkan draf penghapusan satu transaksi untuk ditinjau pengguna. Selalu panggil search_transactions terlebih dahulu untuk mendapatkan transactionId yang tepat.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        transactionId: { type: Type.STRING },
      },
      required: ["transactionId"],
    },
  },
];

export const overviewArgsSchema = z.object({
  period: z.enum(["day", "week", "month", "year"]).default("month"),
});

export const searchArgsSchema = z.object({
  period: z.enum(["day", "week", "month", "previous_month", "year"]).optional(),
  fromDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  toDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  type: z.enum(["income", "expense", "transfer"]).optional(),
  categoryGroup: z
    .enum(["operasional", "cicilan", "pendidikan", "saving"])
    .optional(),
  accountName: z.string().trim().max(80).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

export const budgetArgsSchema = z.object({
  monthsBack: z.coerce.number().int().min(0).max(12).default(0),
});

export const analyticsArgsSchema = z.object({
  period: z.enum(["day", "week", "month", "year"]).default("month"),
  offset: z.coerce.number().int().min(-12).max(0).default(0),
  periodsCount: z.coerce.number().int().min(1).max(3).default(1),
});

export const simulationArgsSchema = z.object({
  scenario: z.enum([
    "savings_goal",
    "budget_change",
    "expense_reduction",
    "debt_vs_emergency",
    "monthly_surplus",
  ]),
  targetAmount: z.number().finite().min(0).optional(),
  currentSaved: z.number().finite().min(0).optional(),
  months: z.number().int().min(1).max(360).optional(),
  monthlyIncome: z.number().finite().min(0).optional(),
  monthlyExpense: z.number().finite().min(0).optional(),
  monthlySurplus: z.number().finite().optional(),
  currentBudgetLimit: z.number().finite().min(0).optional(),
  proposedBudgetLimit: z.number().finite().min(0).optional(),
  currentSpent: z.number().finite().min(0).optional(),
  reductionPercent: z.number().finite().min(0).max(100).optional(),
  monthlyInstallment: z.number().finite().min(0).optional(),
  extraMonthlyCash: z.number().finite().min(0).optional(),
  debtRemaining: z.number().finite().min(0).optional(),
  emergencyFundTarget: z.number().finite().min(0).optional(),
  emergencyFundCurrent: z.number().finite().min(0).optional(),
});

export const guideArgsSchema = z.object({
  topic: z.string().trim().max(120).optional(),
});

export const prepareCreateDraftArgsSchema = z.object({
  type: z.enum(["expense", "income"]),
  amount: z.coerce.number().finite().positive(),
  categoryGroup: z
    .enum(["operasional", "cicilan", "pendidikan", "saving"])
    .optional(),
  subCategory: z.string().trim().max(100).optional(),
  accountName: z.string().trim().max(80).optional(),
  accountId: z.string().uuid().optional(),
  occurredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  occurredTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  note: z.string().trim().max(500).optional(),
});

export const prepareUpdateDraftArgsSchema = z.object({
  transactionId: z.string().uuid(),
  title: z.string().trim().max(120).optional(),
  amount: z.coerce.number().finite().positive().optional(),
  type: z.enum(["expense", "income", "transfer"]).optional(),
  categoryGroup: z
    .enum(["operasional", "cicilan", "pendidikan", "saving"])
    .optional(),
  subCategory: z.string().trim().max(100).optional(),
  accountName: z.string().trim().max(80).optional(),
  accountId: z.string().uuid().optional(),
  occurredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  occurredTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  note: z.string().trim().max(500).optional(),
});

export const prepareDeleteDraftArgsSchema = z.object({
  transactionId: z.string().uuid(),
});

export const APP_GUIDE_TOPICS: Array<{
  key: string;
  keywords: string[];
  answer: string;
  link?: ChatMessageLink;
}> = [
  {
    key: "balance_vs_cashflow",
    keywords: [
      "saldo",
      "berbeda",
      "selisih",
      "arus kas",
      "cashflow",
      "opening",
    ],
    answer:
      "Total Aset adalah jumlah saldo terkini seluruh rekening yang diikutkan dalam kekayaan bersih (termasuk saldo awal). Sedangkan Pemasukan/Pengeluaran (Net Cashflow) di Home hanya menghitung transaksi dalam rentang periode terpilih (Hari, Minggu, Bulan sesuai tanggal cut-off, atau Tahun). Transfer internal antarrekening tidak dihitung sebagai pemasukan atau pengeluaran baru.",
    link: { label: "Lihat Analytics", href: CHAT_ALLOWED_ROUTES.analytics },
  },
  {
    key: "cutoff",
    keywords: ["cut-off", "cutoff", "tanggal", "periode", "gajian"],
    answer:
      "Periode bulanan Kasin.ID mengikuti tanggal cut-off buku kas (default tanggal 1, bisa diubah Owner ke 1–31 di Akun & Pengaturan). Budget Bulanan dan Net Cashflow Bulan Ini memakai rentang cut-off tersebut.",
    link: { label: "Buka Budget", href: CHAT_ALLOWED_ROUTES.budget },
  },
  {
    key: "quick_input",
    keywords: ["catat", "tambah", "edit", "hapus", "suara", "struk", "mutasi"],
    answer:
      "Kamu bisa mencatat, mengubah, atau menghapus transaksi langsung lewat Live Chat dengan meninjau kartu draf lalu menekan tombol konfirmasi. Untuk input suara, scan struk/mutasi, atau perubahan budget, planner, cicilan, dan transfer, gunakan tombol + (Quick Input) atau layar fitur terkait.",
    link: { label: "Lihat Transaksi", href: CHAT_ALLOWED_ROUTES.transactions },
  },
  {
    key: "privacy_roles",
    keywords: ["privasi", "sembunyi", "owner", "member", "anggota", "undang"],
    answer:
      "Mode Privasi menyembunyikan nominal di Home dan menonaktifkan pengiriman/pembacaan chat berisi nominal sampai dibuka kembali di Akun. Semua anggota aktif bisa mencatat transaksi dan membaca buku kas bersama, sedangkan pengaturan buku kas dan undangan hanya untuk Owner. Chat Pribadi hanya bisa dibaca pembuatnya.",
    link: { label: "Akun & Pengaturan", href: CHAT_ALLOWED_ROUTES.account },
  },
];
