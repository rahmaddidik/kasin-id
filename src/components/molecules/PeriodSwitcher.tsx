"use client";

// #region IMPORT
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { PERIOD_OPTIONS } from "@/constants/transactions";
import type { PeriodScope } from "@/types/domain";
// #endregion

// #region INTERFACE
export interface PeriodSwitcherProps {
  value: PeriodScope;
  onChange: (period: PeriodScope) => void;
  ariaLabel?: string;
}
// #endregion

// #region MAIN RENDER
export const PeriodSwitcher = ({
  value,
  onChange,
  ariaLabel = "Periode cashflow",
}: PeriodSwitcherProps) => (
  <SegmentedTabGroup
    variant="segmented"
    value={value}
    onChange={onChange}
    ariaLabel={ariaLabel}
    options={PERIOD_OPTIONS.map(({ key, label }) => ({ value: key, label }))}
  />
);
// #endregion

// #region STYLES
// #endregion
