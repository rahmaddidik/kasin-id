const idNumberFormatter = new Intl.NumberFormat("id-ID");

export const formatCompactRupiahNumber = (
  abs: number,
  maxDecimals: 1 | 2 = 2,
): string | null => {
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const formatted = Number.isInteger(jt)
      ? String(jt)
      : jt.toFixed(maxDecimals).replace(/0$/, "").replace(".", ",");
    return `${formatted}jt`;
  }
  if (abs >= 1_000) {
    return `${Math.round(abs / 1_000)}rb`;
  }
  return null;
};

export const formatRupiah = (
  amount: number,
  options?: {
    signed?: boolean;
    compact?: boolean;
    masked?: boolean;
    withoutPrefix?: boolean;
  },
): string => {
  const prefix = options?.withoutPrefix ? "" : "Rp ";

  if (options?.masked) {
    return `${prefix}••••••`;
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : options?.signed && amount > 0 ? "+" : "";

  if (options?.compact) {
    const compact = formatCompactRupiahNumber(abs, 2);
    if (compact) {
      return `${sign}${prefix}${compact}`;
    }
  }

  const formatted = idNumberFormatter.format(abs);
  return `${sign}${prefix}${formatted}`;
};

export const formatThousands = (value: number): string => {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return idNumberFormatter.format(Math.max(Math.trunc(value), 0));
};

export const parseCurrencyDigits = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
};
