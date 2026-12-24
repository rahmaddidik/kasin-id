"use client";

// #region IMPORT
import { useState } from "react";
import {
  TransferAssetForm,
  type TransferStep,
} from "@/components/organisms/assets/TransferAssetForm";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import type { Account } from "@/types/domain";
// #endregion

// #region INTERFACE
export interface ManualTransferSubPanelProps {
  accounts: Account[];
  initialAmount?: number;
  initialFromAccountId?: string;
  initialToAccountId?: string;
}
// #endregion

// #region MAIN RENDER
export const ManualTransferSubPanel = ({
  accounts,
  initialAmount,
  initialFromAccountId,
  initialToAccountId,
}: ManualTransferSubPanelProps) => {
  const { close } = useOverlayRoute();
  const [step, setStep] = useState<TransferStep>("form");
  const [autoFocusAmount, setAutoFocusAmount] = useState(true);

  return (
    <TransferAssetForm
      accounts={accounts}
      step={step}
      onStepChange={(nextStep) => {
        setAutoFocusAmount(false);
        setStep(nextStep);
      }}
      variant="quick-input"
      autoFocusAmount={autoFocusAmount}
      showDateField
      defaultAmount={1_500_000}
      defaultNote="Top up reksa dana rutin"
      initialAmount={initialAmount}
      initialFromAccountId={initialFromAccountId}
      initialToAccountId={initialToAccountId}
      submitLabel="Simpan Transfer Aset"
      onSuccess={close}
    />
  );
};
// #endregion

// #region STYLES
// #endregion
