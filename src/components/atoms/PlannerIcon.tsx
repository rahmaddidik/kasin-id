"use client";

// #region IMPORT
import { Car, GraduationCap, Plane, Sparkles, Tent } from "lucide-react";
import type { PlannerIconKey } from "@/types/domain";
// #endregion

// #region INTERFACE
export interface PlannerIconProps {
  iconKey: PlannerIconKey;
  size?: number;
  className?: string;
}
// #endregion

// #region MAIN RENDER
export const PlannerIcon = ({
  iconKey,
  size = 18,
  className,
}: PlannerIconProps) => {
  switch (iconKey) {
    case "plane":
      return <Plane size={size} className={className} />;
    case "tent":
      return <Tent size={size} className={className} />;
    case "car":
      return <Car size={size} className={className} />;
    case "education":
      return <GraduationCap size={size} className={className} />;
    case "sparkles":
      return <Sparkles size={size} className={className} />;
  }
};
// #endregion

// #region STYLES
// #endregion
