import type { AnalyticsPoint } from "@/types/domain";
import { formatCompactRupiahNumber } from "./formatCurrency";

export const CHART_HEIGHT = 215;

const niceStep = (rawRange: number, tickCount: number): number => {
  if (rawRange <= 0) return 1_000_000;
  const rough = rawRange / Math.max(tickCount - 1, 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / magnitude;
  const niceFraction =
    fraction <= 1
      ? 1
      : fraction <= 2
        ? 2
        : fraction <= 2.5
          ? 2.5
          : fraction <= 5
            ? 5
            : 10;
  return niceFraction * magnitude;
};

export const computeYBounds = (
  points: readonly AnalyticsPoint[],
): { min: number; max: number; ticks: number[]; hasNegative: boolean } => {
  const allValues = points.flatMap((p) =>
    [p.current, p.baseline].filter((v): v is number => v !== null),
  );
  const rawMin = Math.min(...allValues, 0);
  const rawMax = Math.max(...allValues, 0);
  const hasNegative = rawMin < 0;

  if (rawMin === 0 && rawMax === 0) {
    return {
      min: 0,
      max: 4_000_000,
      ticks: [0, 1_000_000, 2_000_000, 3_000_000],
      hasNegative: false,
    };
  }

  if (!hasNegative) {
    const step = niceStep(rawMax * 1.15, 4);
    const max = step * 3;
    return {
      min: 0,
      max: Math.max(max, Math.ceil(rawMax * 1.08)),
      ticks: [0, step, step * 2, step * 3],
      hasNegative: false,
    };
  }

  const span = Math.max(rawMax - rawMin, 100_000);
  const step = niceStep(span * 1.15, 4);
  const min = Math.floor((rawMin * 1.08) / step) * step;
  const ticks: number[] = [];
  for (let val = min; ticks.length < 4 || val <= rawMax; val += step) {
    ticks.push(val);
    if (ticks.length >= 5) break;
  }
  if (!ticks.includes(0)) {
    ticks.push(0);
    ticks.sort((a, b) => a - b);
  }
  const max = Math.max(ticks[ticks.length - 1], Math.ceil(rawMax * 1.08));

  return { min, max, ticks, hasNegative: true };
};

export const formatCompactAxisTick = (
  value: number,
  hasNegative: boolean,
): string => {
  if (value === 0) return hasNegative ? "Rp 0" : "0";
  const sign = value > 0 && hasNegative ? "+" : value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const compact = formatCompactRupiahNumber(abs, 1);
  return `${sign}${compact ?? `${Math.round(abs / 1_000)}rb`}`;
};

export const formatPointBadge = (value: number): string => {
  if (value === 0) return "Rp 0";
  const sign = value > 0 ? "+" : "-";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    return `${sign}${jt.toFixed(1).replace(".", ",")}jt`;
  }
  return `${sign}${Math.round(abs / 1_000)}rb`;
};

export const formatBarTopValue = (value: number): string => {
  if (value === 0) return "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return (abs / 1_000_000).toFixed(1).replace(".", ",");
  }
  return `${Math.round(abs / 1_000)}rb`;
};
