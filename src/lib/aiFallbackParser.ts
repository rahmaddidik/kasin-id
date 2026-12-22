import type {
  AiInsightsInput,
  AiParseReceiptInput,
  AiParseVoiceInput,
} from "@/schemas/ai.schema";
import type {
  Account,
  AiDraftTransaction,
  AiParseResult,
  CategoryGroupKey,
  TransactionType,
} from "@/types/domain";
import {
  formatDisplayDate,
  formatDisplayTime,
  formatIsoTimestampWib,
  getReferenceNow,
} from "@/utils/dateFormat";

export interface AiParserContext {
  accounts: readonly Account[];
  now?: Date;
}

const parseIndonesianAmount = (text: string): number | null => {
  const jutaMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/i);
  if (jutaMatch) {
    const raw = Number(jutaMatch[1].replace(",", "."));
    if (!Number.isNaN(raw)) return Math.round(raw * 1_000_000);
  }

  const ribuMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:ribu|rb)\b/i);
  if (ribuMatch) {
    const raw = Number(ribuMatch[1].replace(",", "."));
    if (!Number.isNaN(raw)) return Math.round(raw * 1_000);
  }

  const rupiahMatch = text.match(/(?:rp\.?\s*)(\d{1,3}(?:[.,]\d{3})+|\d{4,})/i);
  if (rupiahMatch) {
    const cleaned = Number(rupiahMatch[1].replace(/[.,]/g, ""));
    if (!Number.isNaN(cleaned)) return cleaned;
  }

  const plainDigits = text.match(/\b(\d{4,})\b/);
  if (plainDigits) {
    const cleaned = Number(plainDigits[1]);
    if (!Number.isNaN(cleaned)) return cleaned;
  }

  return null;
};

const detectAccountId = (
  text: string,
  accounts: readonly Account[],
): string => {
  const lower = text.toLowerCase();

  const directMatch = accounts.find((acc) => {
    const nameLower = acc.name.toLowerCase();
    const codeLower = acc.shortCode.toLowerCase();
    const tokens = nameLower.split(/[\s·-]+/).filter((t) => t.length >= 3);
    return (
      (codeLower.length >= 2 && lower.includes(codeLower)) ||
      tokens.some((token) => lower.includes(token))
    );
  });
  if (directMatch) return directMatch.id;

  if (
    lower.includes("gopay") ||
    lower.includes("ovo") ||
    lower.includes("spay") ||
    lower.includes("ewallet")
  ) {
    return (
      accounts.find((acc) => acc.kind === "ewallet")?.id ??
      accounts[0]?.id ??
      ""
    );
  }
  if (
    lower.includes("bibit") ||
    lower.includes("investasi") ||
    lower.includes("reksa")
  ) {
    return (
      accounts.find((acc) => acc.kind === "investment")?.id ??
      accounts[0]?.id ??
      ""
    );
  }
  if (
    lower.includes("cash") ||
    lower.includes("tunai") ||
    lower.includes("dompet")
  ) {
    return (
      accounts.find((acc) => acc.kind === "cash")?.id ?? accounts[0]?.id ?? ""
    );
  }

  return accounts[0]?.id ?? "";
};

const detectTypeAndCategory = (
  text: string,
): {
  type: TransactionType;
  categoryGroup: CategoryGroupKey;
  subCategory: string;
} => {
  const lower = text.toLowerCase();

  if (
    lower.includes("gaji") ||
    lower.includes("bonus") ||
    lower.includes("freelance") ||
    lower.includes("refund") ||
    lower.includes("cashback") ||
    lower.includes("dividen") ||
    lower.includes("terima") ||
    lower.includes(" cr ")
  ) {
    const subCategory = lower.includes("gaji")
      ? "Gaji Bulanan"
      : lower.includes("refund") || lower.includes("cashback")
        ? "Refund / Cashback"
        : lower.includes("freelance")
          ? "Freelance"
          : "Bonus & Proyek";
    return { type: "income", categoryGroup: "saving", subCategory };
  }

  if (
    lower.includes("transfer") ||
    lower.includes("top up") ||
    lower.includes("topup") ||
    lower.includes("nabung") ||
    lower.includes("tabung") ||
    lower.includes("invest") ||
    lower.includes("reksa") ||
    lower.includes("bibit")
  ) {
    return {
      type: "transfer",
      categoryGroup: "saving",
      subCategory:
        lower.includes("invest") ||
        lower.includes("bibit") ||
        lower.includes("reksa")
          ? "Investasi"
          : "Dana Darurat",
    };
  }

  if (
    lower.includes("kpr") ||
    lower.includes("cicil") ||
    lower.includes("angsur") ||
    lower.includes("kartu kredit") ||
    lower.includes("credit card") ||
    lower.includes("paylater") ||
    lower.includes("pay later") ||
    lower.includes("kta")
  ) {
    return {
      type: "expense",
      categoryGroup: "cicilan",
      subCategory:
        lower.includes("paylater") || lower.includes("pay later")
          ? "Paylater"
          : lower.includes("kartu kredit") || lower.includes("credit card")
            ? "Credit Card"
            : lower.includes("kta")
              ? "KTA"
              : "Bank",
    };
  }

  if (
    lower.includes("spp") ||
    lower.includes("sekolah") ||
    lower.includes("les") ||
    lower.includes("kursus")
  ) {
    return {
      type: "expense",
      categoryGroup: "pendidikan",
      subCategory: lower.includes("les") ? "Les Anak" : "SPP Sekolah",
    };
  }

  if (
    lower.includes("bensin") ||
    lower.includes("bbm") ||
    lower.includes("pertamax") ||
    lower.includes("pertalite")
  ) {
    return {
      type: "expense",
      categoryGroup: "operasional",
      subCategory: "Bensin",
    };
  }

  if (
    lower.includes("listrik") ||
    lower.includes("pln") ||
    lower.includes("pam") ||
    lower.includes("air")
  ) {
    return {
      type: "expense",
      categoryGroup: "operasional",
      subCategory: "Listrik & PAM",
    };
  }

  if (
    lower.includes("grocer") ||
    lower.includes("alfamart") ||
    lower.includes("indomaret") ||
    lower.includes("superindo") ||
    lower.includes("belanja")
  ) {
    return {
      type: "expense",
      categoryGroup: "operasional",
      subCategory: "Groceries",
    };
  }

  return {
    type: "expense",
    categoryGroup: "operasional",
    subCategory: "Makan & Minuman",
  };
};

const extractMerchantLabel = (clause: string, fallback: string): string => {
  const knownMerchants = [
    "Alfamart",
    "Indomaret",
    "Superindo",
    "Shell",
    "Pertamina",
    "Kopi Kenangan",
    "Starbucks",
    "Grab",
    "Gojek",
    "Tokopedia",
    "Shopee",
  ];

  const lower = clause.toLowerCase();
  const matched = knownMerchants.find((m) => lower.includes(m.toLowerCase()));
  if (matched) return matched;

  const cleaned = clause
    .replace(/\d+(?:[.,]\d+)?\s*(?:juta|jt|ribu|rb)?/gi, "")
    .replace(
      /\b(barusan|beli|bayar|pakai|ke|di|untuk|masuk|terima|sama|top up|transfer|rp|db|cr)\b/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

  return cleaned.length >= 3 ? cleaned.slice(0, 32) : fallback;
};

const buildDraftFromClause = (
  clause: string,
  index: number,
  source: "voice_ai" | "scan_ai",
  accounts: readonly Account[],
  now: Date,
): AiDraftTransaction => {
  const amount = parseIndonesianAmount(clause) ?? 75_000;
  const accountId = detectAccountId(clause, accounts);
  const { type, categoryGroup, subCategory } = detectTypeAndCategory(clause);
  const merchant = extractMerchantLabel(clause, subCategory);
  const lower = clause.toLowerCase();
  const targetAccountId =
    type === "transfer"
      ? (accounts.find(
          (acc) =>
            acc.id !== accountId &&
            (lower.includes("invest") || lower.includes("bibit")
              ? acc.kind === "investment"
              : lower.includes("ovo") || lower.includes("gopay")
                ? acc.kind === "ewallet"
                : true),
        )?.id ?? accounts.find((acc) => acc.id !== accountId)?.id)
      : undefined;

  const title =
    merchant.toLowerCase() === subCategory.toLowerCase()
      ? subCategory
      : `${subCategory} · ${merchant}`;

  return {
    id: `draft-${Date.now()}-${index}`,
    title,
    merchant,
    amount,
    type,
    categoryGroup,
    subCategory,
    accountId,
    targetAccountId,
    source,
    confidence: 96 - Math.min(index * 2, 8),
    occurredAt: formatIsoTimestampWib(now),
    displayDate: formatDisplayDate(now),
    displayTime: formatDisplayTime(now),
    note: clause.trim(),
  };
};

export const fallbackParseVoice = (
  input: AiParseVoiceInput,
  context: AiParserContext = { accounts: [] },
): AiParseResult => {
  const now = context.now ?? getReferenceNow();
  const transcript = input.transcript?.trim() || "Transaksi cepat Kasin.ID";

  const clauses = transcript
    .split(/,\s*sama\s+|,\s*lalu\s+|,\s*dan\s+|\n|;/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const drafts = clauses.map((clause, idx) =>
    buildDraftFromClause(clause, idx, "voice_ai", context.accounts, now),
  );

  return {
    engine: "smart-local",
    summary: `${drafts.length} transaksi diekstrak dari catatan suara`,
    transcript,
    drafts,
  };
};

export const fallbackParseReceipt = (
  input: AiParseReceiptInput,
  context: AiParserContext = { accounts: [] },
): AiParseResult => {
  const now = context.now ?? getReferenceNow();
  const defaultAccountId = context.accounts[0]?.id ?? "";
  const secondaryAccountId =
    context.accounts.find((acc) => acc.id !== defaultAccountId)?.id ??
    defaultAccountId;
  const occurredAt = formatIsoTimestampWib(now);
  const displayDate = formatDisplayDate(now);
  const displayTime = formatDisplayTime(now);

  if (input.mode === "mutation") {
    const rawLines = (input.textContent?.trim() || "")
      .split(/\n|;/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (rawLines.length > 0) {
      const drafts = rawLines.map((line, idx) => {
        const draft = buildDraftFromClause(
          line,
          idx,
          "scan_ai",
          context.accounts,
          now,
        );
        return {
          ...draft,
          receiptFilename: input.filename || "mutasi-rekening.txt",
        };
      });

      return {
        engine: "smart-local",
        summary: `${drafts.length} entri mutasi diekstrak dari ${input.filename || "mutasi"}`,
        drafts,
      };
    }

    return {
      engine: "smart-local",
      summary: "2 entri mutasi rekening diekstrak dari screenshot mutasi",
      drafts: [
        {
          id: `draft-mut-${Date.now()}-1`,
          title: "Kopi Kenangan · QRIS",
          merchant: "Kopi Kenangan",
          amount: 68_000,
          type: "expense",
          categoryGroup: "operasional",
          subCategory: "Makan & Minuman",
          accountId: defaultAccountId,
          source: "scan_ai",
          confidence: 97,
          occurredAt,
          displayDate,
          displayTime,
          note: "QRIS Kopi Kenangan dari mutasi rekening",
          receiptFilename: input.filename || "mutasi-rekening.png",
        },
        {
          id: `draft-mut-${Date.now()}-2`,
          title: "Top Up E-Wallet · Transfer",
          merchant: "E-Wallet",
          amount: 150_000,
          type: "transfer",
          categoryGroup: "saving",
          subCategory: "Dana Darurat",
          accountId: defaultAccountId,
          targetAccountId: secondaryAccountId,
          source: "scan_ai",
          confidence: 95,
          occurredAt,
          displayDate,
          displayTime,
          note: "Top up e-wallet dari mutasi rekening",
          receiptFilename: input.filename || "mutasi-rekening.png",
        },
      ],
    };
  }

  return {
    engine: "smart-local",
    summary:
      "Kasin.ID otomatis ekstrak Superindo Mart, 4 item, total Rp 385.000",
    drafts: [
      {
        id: `draft-ocr-${Date.now()}-1`,
        title: "Belanja Bulanan Superindo",
        merchant: "Superindo Mart",
        amount: 385_000,
        type: "expense",
        categoryGroup: "operasional",
        subCategory: "Groceries",
        accountId: defaultAccountId,
        source: "scan_ai",
        confidence: 99,
        occurredAt,
        displayDate,
        displayTime,
        note: input.filename
          ? `Hasil OCR ${input.filename}`
          : "Struk belanja Superindo Mart · QRIS",
        receiptFilename: input.filename || "struk-belanja.jpg",
        items: [
          { name: "Beras Pandan 5kg", qtyLabel: "1x", amount: 74_500 },
          { name: "Minyak Goreng 2L", qtyLabel: "1x", amount: 38_000 },
          { name: "Susu & Buah Segar", qtyLabel: "1 paket", amount: 152_500 },
          { name: "Kebutuhan Dapur", qtyLabel: "1 paket", amount: 120_000 },
        ],
      },
    ],
  };
};

export const fallbackGenerateInsight = (input: AiInsightsInput): string => {
  const diff = input.totalIncome - input.totalExpense;
  if (diff >= 0) {
    return `${input.periodLabel} surplus ${input.surplusPercent}%. Fokus jaga pos ${input.topCategoryLabel} agar target Saving keluarga tetap optimal.`;
  }
  return `Pengeluaran ${input.periodLabel} melampaui pemasukan. Tinjau ulang batas ${input.topCategoryLabel} dan tunda pengeluaran non-prioritas.`;
};
