"use client";

// #region IMPORT
import Tab, { type TabProps } from "@mui/material/Tab";
import Tabs, { type TabsProps } from "@mui/material/Tabs";
import type { ReactNode } from "react";
// #endregion

// #region INTERFACE
export type SegmentedTabValue = string | number;

export interface SegmentedTabOption<T extends SegmentedTabValue> {
  value: T;
  label: ReactNode;
  icon?: TabProps["icon"];
  iconPosition?: TabProps["iconPosition"];
  disabled?: boolean;
  ariaLabel?: string;
  tone?: "expense" | "income" | "transfer";
}

export interface SegmentedTabGroupProps<T extends SegmentedTabValue>
  extends Omit<TabsProps, "value" | "onChange" | "children"> {
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  disabled?: boolean;
  tabProps?: Omit<
    TabProps,
    "value" | "label" | "icon" | "iconPosition" | "disabled"
  >;
}
// #endregion

// #region MAIN RENDER
export const SegmentedTabGroup = <T extends SegmentedTabValue>({
  options,
  value,
  onChange,
  variant = "pill",
  ariaLabel,
  "aria-label": ariaLabelProp,
  disabled,
  tabProps,
  ...tabsProps
}: SegmentedTabGroupProps<T>) => (
  <Tabs
    {...tabsProps}
    value={value}
    variant={variant}
    aria-label={ariaLabel ?? ariaLabelProp}
    onChange={(_, nextValue: T) => onChange(nextValue)}
  >
    {options.map((option) => (
      <Tab
        {...tabProps}
        key={String(option.value)}
        value={option.value}
        label={option.label}
        icon={option.icon}
        iconPosition={
          option.iconPosition ?? (option.icon ? "start" : undefined)
        }
        aria-label={option.ariaLabel}
        data-tone={option.tone}
        disabled={disabled || option.disabled}
      />
    ))}
  </Tabs>
);
// #endregion

// #region STYLES
// #endregion
