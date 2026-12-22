"use client";

// #region IMPORT
import { useState } from "react";
import {
  TransferAssetForm,
  type TransferStep,
} from "@/components/organisms/assets/TransferAssetForm";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import type { Account } from "@/types/domain";
// #endregion

// #region INTERFACE
export interface TransferAssetSheetProps {
  accounts: Account[];
}
// #endregion

// #region MAIN RENDER
export const TransferAssetSheet = ({ accounts }: TransferAssetSheetProps) => {
  const { searchParams, close } = useOverlayRoute();
  const [step, setStep] = useState<TransferStep>("form");

  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.transferAsset;

  const sheetTitle =
    step === "form"
      ? "Transfer Antar Aset"
      : step === "pick-source"
        ? "Pilih Akun Sumber"
        : "Pilih Akun Tujuan";

  const sheetSubtitle =
    step === "form"
      ? "Pindahkan saldo antar bank, investasi & e-wallet"
      : step === "pick-source"
        ? "Pilih akun sumber dana untuk transfer antar aset"
        : "Pilih akun tujuan untuk transfer antar aset";

  return (
    <BottomSheet
      open={isOpen}
      title={sheetTitle}
      subtitle={sheetSubtitle}
      onClose={close}
    >
      <TransferAssetForm
        accounts={accounts}
        step={step}
        onStepChange={setStep}
        variant="sheet"
        showPresets
        defaultAmount={2_000_000}
        defaultNote="Top up investasi reksa dana"
        submitLabel="Konfirmasi Transfer Aset"
        resetKey={isOpen}
        onSuccess={close}
      />
    </BottomSheet>
  );
};
// #endregion

// #region STYLES
// #endregion
