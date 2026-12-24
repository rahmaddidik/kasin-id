import {
  addDays as addDaysFns,
  differenceInCalendarMonths,
  format,
  isValid,
  parse,
  parseISO,
} from "date-fns";
import { id } from "date-fns/locale/id";
import { env } from "@/constants/env";
import type { DebtItem } from "@/types/domain";

export const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export const MONTH_FULL_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const toWibParts = (date: Date) => {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    seconds: shifted.getUTCSeconds(),
  };
};

const toWibWallDate = (date: Date): Date => {
  const p = toWibParts(date);
  return new Date(p.year, p.month, p.day, p.hours, p.minutes, p.seconds);
};

const parseIsoSafe = (value?: string | Date): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return isValid(value) ? value : null;
  }
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
};

export const getReferenceNow = (): Date =>
  env.useMockApi ? new Date("2026-11-20T12:30:00+07:00") : new Date();

export const formatIsoDate = (date: Date): string =>
  format(toWibWallDate(date), "yyyy-MM-dd");

export const formatIsoTimestampWib = (date: Date): string =>
  `${format(toWibWallDate(date), "yyyy-MM-dd'T'HH:mm:ss")}+07:00`;

export const formatDisplayDate = (date: Date): string => {
  const wall = toWibWallDate(date);
  return `${format(wall, "dd")} ${MONTH_SHORT_NAMES[wall.getMonth()]} ${format(wall, "yyyy")}`;
};

export const formatDisplayTime = (date: Date): string =>
  `${format(toWibWallDate(date), "HH:mm")} WIB`;

export const formatShortMonthYear = (date: Date): string => {
  const wall = toWibWallDate(date);
  return `${MONTH_SHORT_NAMES[wall.getMonth()]} ${format(wall, "yyyy")}`;
};

export const formatFullMonthYear = (date: Date): string =>
  format(toWibWallDate(date), "MMMM yyyy", { locale: id });

export const addDays = (date: Date, delta: number): Date =>
  addDaysFns(date, delta);

export const addMonths = (date: Date, delta: number): Date => {
  const p = toWibParts(date);
  const totalMonths = p.year * 12 + p.month + delta;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  return new Date(
    Date.UTC(targetYear, targetMonth, Math.min(p.day, 28), p.hours, p.minutes) -
      WIB_OFFSET_MS,
  );
};

export interface QuickDateOption {
  label: string;
  occurredAt: string;
  displayDate: string;
  displayTime: string;
}

export const getQuickDateOptions = (
  now: Date = getReferenceNow(),
): QuickDateOption[] => {
  const offsets: readonly {
    delta: number;
    suffix: string;
    hour: number;
    min: number;
  }[] = [
    { delta: 0, suffix: "Hari ini", hour: 12, min: 30 },
    { delta: -1, suffix: "Kemarin", hour: 18, min: 15 },
    { delta: -2, suffix: "2 hari lalu", hour: 10, min: 0 },
  ];

  return offsets.map(({ delta, suffix, hour, min }) => {
    const base = addDays(now, delta);
    const p = toWibParts(base);
    const target = new Date(
      Date.UTC(p.year, p.month, p.day, hour, min, 0) - WIB_OFFSET_MS,
    );
    const displayDate = formatDisplayDate(target);
    return {
      label: `${displayDate} · ${suffix}`,
      occurredAt: formatIsoTimestampWib(target),
      displayDate,
      displayTime: formatDisplayTime(target),
    };
  });
};

export const getQuickDateSelectOptions = (
  now: Date = getReferenceNow(),
): { label: string; value: string }[] =>
  getQuickDateOptions(now).map((item) => ({
    label: item.label,
    value: item.occurredAt,
  }));

export const getDebtPaymentCycleOptions = (
  now: Date = getReferenceNow(),
): { label: string; value: string }[] => [
  {
    label: `Siklus Tagihan ${formatFullMonthYear(addMonths(now, 1))}`,
    value: "next_cycle",
  },
  {
    label: `Bulan Berjalan · ${formatShortMonthYear(now)}`,
    value: "current_month",
  },
];

export const resolveTransactionDateLabels = (
  occurredAt: string,
  fallbackNow: Date = getReferenceNow(),
): { displayDate: string; displayTime: string } => {
  const parsed = parseIsoSafe(occurredAt);
  const safeDate = parsed ?? fallbackNow;
  return {
    displayDate: formatDisplayDate(safeDate),
    displayTime: formatDisplayTime(safeDate),
  };
};

export const toDateInputValue = (value?: string | Date): string => {
  const parsed = parseIsoSafe(value);
  return parsed ? format(toWibWallDate(parsed), "yyyy-MM-dd") : "";
};

export const toDateTimeInputValue = (value?: string | Date): string => {
  const parsed = parseIsoSafe(value);
  return parsed ? format(toWibWallDate(parsed), "yyyy-MM-dd'T'HH:mm") : "";
};

export const toTimeInputValue = (value?: string | Date): string => {
  const parsed = parseIsoSafe(value);
  return parsed ? format(toWibWallDate(parsed), "HH:mm") : "";
};

export const fromDateInputValue = (
  dateStr: string,
  fallbackIso?: string,
): string => {
  if (!dateStr) return "";
  const parsed = parse(dateStr, "yyyy-MM-dd", new Date());
  if (!isValid(parsed)) return "";
  const fallback = parseIsoSafe(fallbackIso) ?? getReferenceNow();
  const timePart = format(toWibWallDate(fallback), "HH:mm:ss");
  return `${format(parsed, "yyyy-MM-dd")}T${timePart}+07:00`;
};

export const fromDateTimeInputValue = (dateTimeStr: string): string => {
  if (!dateTimeStr) return "";
  const parsed = parse(dateTimeStr, "yyyy-MM-dd'T'HH:mm", new Date());
  if (!isValid(parsed)) return "";
  return `${format(parsed, "yyyy-MM-dd'T'HH:mm")}:00+07:00`;
};

export const fromTimeInputValue = (
  timeStr: string,
  fallbackIso?: string,
): string => {
  if (!timeStr) return "";
  const parsed = parse(timeStr, "HH:mm", new Date());
  if (!isValid(parsed)) return "";
  const fallback = parseIsoSafe(fallbackIso) ?? getReferenceNow();
  const datePart = format(toWibWallDate(fallback), "yyyy-MM-dd");
  return `${datePart}T${format(parsed, "HH:mm")}:00+07:00`;
};

export const formatDatePickerDisplay = (
  value: string | undefined,
  mode: "date" | "time" | "datetime",
): string => {
  const parsed = parseIsoSafe(value);
  if (!parsed) return "";
  if (mode === "date") {
    return formatDisplayDate(parsed);
  }
  if (mode === "time") {
    return formatDisplayTime(parsed);
  }
  return `${formatDisplayDate(parsed)} · ${format(toWibWallDate(parsed), "HH:mm")}`;
};

export const getTargetMonthOptions = (
  currentLabel?: string,
  count = 120,
  baseDate: Date = getReferenceNow(),
): { label: string; value: string }[] => {
  const options = Array.from({ length: count }, (_, idx) => {
    const label = formatShortMonthYear(addMonths(baseDate, idx + 1));
    return { label, value: label };
  });
  const trimmed = currentLabel?.trim();
  if (trimmed && !options.some((opt) => opt.value === trimmed)) {
    return [{ label: trimmed, value: trimmed }, ...options];
  }
  return options;
};

export const diffMonthsFromTargetLabel = (
  label: string,
  baseDate: Date = getReferenceNow(),
): number | null => {
  const normalized = label.trim().replace(/\bAgu\b/i, "Agt");
  if (!normalized) return null;
  const baseWall = toWibWallDate(baseDate);
  const parsed = parse(normalized, "MMM yyyy", baseWall, { locale: id });
  if (!isValid(parsed)) return null;
  const diff = differenceInCalendarMonths(parsed, baseWall);
  return Math.min(Math.max(diff, 1), 120);
};

export const formatMonthKey = (date: Date): string =>
  format(toWibWallDate(date), "yyyy-MM");

export const getDefaultFirstDueMonth = (
  dueDay: number,
  baseDate: Date = getReferenceNow(),
): string => {
  const { year, month, day } = toWibParts(baseDate);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Math.min(dueDay, lastDay) < day
    ? formatMonthKey(addMonths(baseDate, 1))
    : formatMonthKey(baseDate);
};

export const getDebtStartMonthOptions = (
  currentValue?: string,
  baseDate: Date = getReferenceNow(),
  futureCount = 12,
): { label: string; value: string }[] => {
  const options = Array.from({ length: futureCount + 1 }, (_, idx) => {
    const target = addMonths(baseDate, idx);
    return {
      label: formatFullMonthYear(target),
      value: formatMonthKey(target),
    };
  });
  const trimmed = currentValue?.trim();
  if (
    trimmed &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(trimmed) &&
    !options.some((opt) => opt.value === trimmed)
  ) {
    const [year, month] = trimmed.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, 15));
    return [{ label: formatFullMonthYear(parsed), value: trimmed }, ...options];
  }
  return options;
};

export const buildIsoDateFromMonthKey = (
  monthKey: string,
  dueDay: number,
): string | null => {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(Math.max(Math.trunc(dueDay), 1), lastDay);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
};

export const formatIsoDateDisplay = (isoDate?: string): string | null => {
  if (!isoDate) return null;
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(
    isoDate.trim(),
  );
  if (!match) return null;
  const year = match[1];
  const monthIndex = Number(match[2]) - 1;
  const day = match[3];
  const monthName = MONTH_SHORT_NAMES[monthIndex];
  if (!monthName) return null;
  return `${day} ${monthName} ${year}`;
};

export const formatDebtDueDate = (
  debt: Pick<
    DebtItem,
    "dueDate" | "dueDay" | "firstDueMonth" | "paymentCycles"
  >,
  fallbackNow: Date = getReferenceNow(),
): string | null => {
  const cycleDueDate =
    debt.paymentCycles?.find((cycle) => !cycle.paid)?.dueDate ??
    debt.paymentCycles?.[debt.paymentCycles.length - 1]?.dueDate;
  const resolvedIso =
    debt.dueDate ??
    cycleDueDate ??
    (debt.firstDueMonth
      ? buildIsoDateFromMonthKey(debt.firstDueMonth, debt.dueDay)
      : null) ??
    buildIsoDateFromMonthKey(
      getDefaultFirstDueMonth(debt.dueDay, fallbackNow),
      debt.dueDay,
    );
  return formatIsoDateDisplay(resolvedIso ?? undefined);
};
