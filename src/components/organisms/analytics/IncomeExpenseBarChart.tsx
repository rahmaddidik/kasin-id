"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import {
  Bar,
  BarChart,
  type BarShapeProps,
  CartesianGrid,
  Rectangle,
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
import { CHART_HEIGHT, formatBarTopValue } from "@/utils/chartFormatters";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface IncomeExpenseBarChartProps {
  barPoints: readonly AnalyticsPoint[];
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export const IncomeExpenseBarChart = ({
  barPoints,
  masked,
}: IncomeExpenseBarChartProps) => {
  const theme = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <Box sx={styles.skeleton} />;
  }

  const mutableBars = barPoints.map((p) => ({ ...p }));
  const checkpointLabel = barPoints.find((p) => p.isCurrentCheckpoint)?.label;
  const maxVal = Math.max(
    ...barPoints.flatMap((p) => [p.income, p.expense]),
    1_000_000,
  );
  const niceMax =
    maxVal > 20_000_000
      ? Math.ceil(maxVal / 15_000_000) * 15_000_000
      : maxVal > 10_000_000
        ? 18_000_000
        : Math.ceil(maxVal / 1_000_000) * 1_000_000;
  const step = niceMax / 3;
  const yTicks = [0, step, step * 2, niceMax];

  const renderXAxisTick = createXAxisTickRenderer(theme, checkpointLabel);
  const renderYAxisTick = createYAxisTickRenderer(theme, {
    masked,
    hasNegative: false,
  });

  const renderBarShape =
    (kind: "income" | "expense") => (props: BarShapeProps) => {
      const { x, y, width, height, index, payload } = props;
      const point = payload as AnalyticsPoint | undefined;
      const isForecast = Boolean(point?.forecast);
      const isCheckpoint = Boolean(point?.isCurrentCheckpoint);
      const val =
        kind === "income" ? (point?.income ?? 0) : (point?.expense ?? 0);

      const solidColor =
        kind === "income"
          ? isCheckpoint
            ? theme.palette.primary.main
            : theme.palette.brand.pink
          : isCheckpoint
            ? theme.palette.grey[700]
            : theme.palette.grey[300];

      const strokeColor =
        kind === "income" ? theme.palette.brand.pink : theme.palette.grey[400];

      return (
        <g key={`${kind}-bar-${index}`}>
          <Rectangle
            x={x}
            y={y}
            width={width}
            height={height}
            radius={[6, 6, 0, 0]}
            fill={isForecast ? theme.palette.background.paper : solidColor}
            stroke={isForecast ? strokeColor : "none"}
            strokeWidth={isForecast ? 1.5 : 0}
            strokeDasharray={isForecast ? "4 3" : undefined}
          />
          {!isForecast && !masked && val > 0 && (
            <text
              x={x + width / 2}
              y={y - 6}
              textAnchor="middle"
              fill={
                kind === "income" && isCheckpoint
                  ? theme.palette.primary.main
                  : isCheckpoint
                    ? theme.palette.grey[700]
                    : kind === "income"
                      ? theme.palette.primary.main
                      : theme.palette.text.secondary
              }
              fontSize={11.5}
              fontWeight={kind === "income" || isCheckpoint ? 700 : 600}
              fontFamily={theme.typography.fontFamily}
            >
              {formatBarTopValue(val)}
            </text>
          )}
          {isForecast && kind === "income" && !masked && (
            <text
              x={x + width + 2}
              y={y - 7}
              textAnchor="middle"
              fill={theme.palette.text.secondary}
              fontSize={12}
              fontWeight={500}
              fontFamily={theme.typography.fontFamily}
            >
              Est.
            </text>
          )}
        </g>
      );
    };

  return (
    <Box sx={styles.container}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT} minWidth={0}>
        <BarChart
          data={mutableBars}
          margin={{ top: 24, right: 8, bottom: 4, left: 0 }}
          barGap={4}
          barCategoryGap="24%"
        >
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
            tick={renderXAxisTick}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            width={40}
            domain={[0, niceMax]}
            ticks={yTicks}
            tick={renderYAxisTick}
          />

          <Tooltip
            labelFormatter={(label) => {
              const range = barPoints.find(
                (point) => point.label === label,
              )?.dateRange;
              return range ? `${label} (${range})` : label;
            }}
            formatter={(value, name) => [
              typeof value === "number" ? formatRupiah(value, { masked }) : "-",
              name === "income" ? "Masuk" : "Keluar",
            ]}
            contentStyle={getChartTooltipStyle(theme)}
          />

          <Bar
            dataKey="income"
            name="income"
            barSize={16}
            shape={renderBarShape("income")}
            isAnimationActive={false}
          />

          <Bar
            dataKey="expense"
            name="expense"
            barSize={16}
            shape={renderBarShape("expense")}
            isAnimationActive={false}
          />
        </BarChart>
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
