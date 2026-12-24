"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  createXAxisTickRenderer,
  createYAxisTickRenderer,
  getChartTooltipStyle,
} from "@/components/organisms/analytics/ChartAxisTicks";
import { useMounted } from "@/hooks/useMounted";
import type { AnalyticsPoint } from "@/types/domain";
import {
  CHART_HEIGHT,
  computeYBounds,
  formatPointBadge,
} from "@/utils/chartFormatters";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface CashflowTrendChartProps {
  points: readonly AnalyticsPoint[];
  currentLegendLabel: string;
  baselineLegendLabel: string;
  masked: boolean;
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  index?: number;
  value?: number | readonly number[] | null;
  payload?: AnalyticsPoint;
}

const resolveNumericValue = (val: unknown): number | null => {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (Array.isArray(val) && typeof val[1] === "number") return val[1];
  return null;
};
// #endregion

// #region MAIN RENDER
export const CashflowTrendChart = ({
  points,
  currentLegendLabel,
  baselineLegendLabel,
  masked,
}: CashflowTrendChartProps) => {
  const theme = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <Box sx={styles.skeleton} />;
  }

  const mutablePoints = points.map((p) => ({ ...p }));
  const checkpoint = points.find((p) => p.isCurrentCheckpoint);
  const { min, max, ticks, hasNegative } = computeYBounds(points);

  const renderXAxisTick = createXAxisTickRenderer(theme, checkpoint?.label);
  const renderYAxisTick = createYAxisTickRenderer(theme, {
    masked,
    hasNegative,
  });

  const renderCurrentDot = (props: CustomDotProps) => {
    const { cx, cy, index, value, payload } = props;
    const numericValue =
      typeof payload?.current === "number"
        ? payload.current
        : resolveNumericValue(value);

    if (cx === undefined || cy === undefined || numericValue === null) {
      return <g key={`empty-cur-${index ?? 0}`} />;
    }

    const isCheckpoint = Boolean(payload?.isCurrentCheckpoint);
    const isNearEnd = index === points.length - 1;
    const isNegativePoint = numericValue < 0;

    return (
      <g key={`cur-dot-${payload?.label ?? index}`}>
        <circle
          cx={cx}
          cy={cy}
          r={isCheckpoint ? 4.5 : 3}
          fill={
            isCheckpoint
              ? theme.palette.primary.main
              : theme.palette.background.paper
          }
          stroke={theme.palette.primary.main}
          strokeWidth={isCheckpoint ? 2 : 1.75}
        />
        {isCheckpoint && !masked && (
          <text
            x={isNegativePoint ? cx + 10 : cx}
            y={isNegativePoint ? cy + 4 : cy - 11}
            textAnchor={
              isNegativePoint ? "start" : isNearEnd ? "end" : "middle"
            }
            fill={theme.palette.primary.main}
            fontSize={12}
            fontWeight={700}
            fontFamily={theme.typography.fontFamily}
          >
            {formatPointBadge(numericValue)}
          </text>
        )}
      </g>
    );
  };

  const renderBaselineDot = (props: CustomDotProps) => {
    const { cx, cy, index, value, payload } = props;
    const numericValue =
      typeof payload?.baseline === "number"
        ? payload.baseline
        : resolveNumericValue(value);

    if (cx === undefined || cy === undefined || numericValue === null) {
      return <g key={`empty-base-${index ?? 0}`} />;
    }

    const isCheckpoint = Boolean(payload?.isCurrentCheckpoint);
    const isLastPoint = index === points.length - 1;
    const showBadge =
      !masked &&
      ((isCheckpoint && payload?.current !== null) ||
        (isLastPoint && !isCheckpoint));

    const currentAboveBaseline = (payload?.current ?? 0) >= numericValue;
    const yOffset = isCheckpoint && currentAboveBaseline ? cy + 16 : cy - 10;

    return (
      <g key={`base-dot-${payload?.label ?? index}`}>
        <circle
          cx={cx}
          cy={cy}
          r={2.75}
          fill={theme.palette.background.paper}
          stroke={theme.palette.grey[400]}
          strokeWidth={1.5}
        />
        {showBadge && (
          <text
            x={isLastPoint ? cx - 4 : cx + 6}
            y={yOffset}
            textAnchor={isLastPoint ? "end" : "start"}
            fill={theme.palette.text.secondary}
            fontSize={12}
            fontWeight={600}
            fontFamily={theme.typography.fontFamily}
          >
            {formatPointBadge(numericValue)}
          </text>
        )}
      </g>
    );
  };

  return (
    <Box sx={styles.container}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT} minWidth={0}>
        <ComposedChart
          data={mutablePoints}
          margin={{ top: 24, right: 20, bottom: 4, left: 4 }}
        >
          <defs>
            <linearGradient
              id="kasinCashflowAreaGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={theme.palette.primary.main}
                stopOpacity={0.22}
              />
              <stop
                offset="100%"
                stopColor={theme.palette.primary.main}
                stopOpacity={0.01}
              />
            </linearGradient>
          </defs>

          <CartesianGrid
            vertical={false}
            stroke={theme.palette.divider}
            strokeWidth={1}
          />

          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            interval={0}
            padding={{ left: 10, right: 10 }}
            tick={renderXAxisTick}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            width={44}
            domain={[min, max]}
            ticks={ticks}
            tick={renderYAxisTick}
          />

          {hasNegative && (
            <ReferenceLine
              y={0}
              stroke={theme.palette.grey[300]}
              strokeWidth={1}
            />
          )}

          {checkpoint && checkpoint.current !== null && (
            <ReferenceLine
              segment={[
                { x: checkpoint.label, y: min },
                { x: checkpoint.label, y: checkpoint.current },
              ]}
              stroke={theme.palette.brand.babyPink}
              strokeWidth={1.5}
            />
          )}

          <Tooltip
            filterNull={!points[0]?.dateRange}
            labelFormatter={(label) => {
              const range = points.find(
                (point) => point.label === label,
              )?.dateRange;
              return range ? `${label} (${range})` : label;
            }}
            formatter={(value, name, entry) => {
              const numeric = resolveNumericValue(value);
              const point = entry.payload as AnalyticsPoint | undefined;
              const baselineRange = point?.baselineDateRange;
              const baselineLabel =
                baselineRange && baselineRange !== point?.dateRange
                  ? `${baselineLegendLabel} (${baselineRange})`
                  : baselineLegendLabel;
              return [
                numeric !== null
                  ? formatRupiah(numeric, { signed: true, masked })
                  : "-",
                name === "current" ? currentLegendLabel : baselineLabel,
              ];
            }}
            contentStyle={getChartTooltipStyle(theme)}
          />

          <Line
            type="monotone"
            dataKey="baseline"
            name="baseline"
            stroke={theme.palette.grey[400]}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={renderBaselineDot}
            activeDot={{ r: 4, fill: theme.palette.grey[500] }}
            isAnimationActive={false}
          />

          <Area
            type="monotone"
            dataKey="current"
            name="current"
            stroke={theme.palette.primary.main}
            strokeWidth={2.5}
            fill="url(#kasinCashflowAreaGradient)"
            dot={renderCurrentDot}
            activeDot={{
              r: 5,
              fill: theme.palette.primary.main,
              stroke: theme.palette.background.paper,
              strokeWidth: 2,
            }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    width: "100%",
    height: CHART_HEIGHT,
  },
  skeleton: {
    width: "100%",
    height: CHART_HEIGHT,
  },
});
// #endregion
