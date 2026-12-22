"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import { Controller, useFormContext } from "react-hook-form";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import type { DebtFormData } from "@/schemas/asset.schema";
import { radiusTokens } from "@/theme";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface DebtLoanAmountCardProps {
  totalLoan: number;
}
// #endregion

// #region MAIN RENDER
export const DebtLoanAmountCard = ({ totalLoan }: DebtLoanAmountCardProps) => {
  const { control } = useFormContext<DebtFormData>();

  return (
    <FormCurrencyCard<DebtFormData>
      name="monthlyInstallment"
      label="ANGSURAN PER BULAN"
      labelVariant="overline"
      labelColor="error.main"
      tone="errorTint"
      size="metric"
      valueColor="error.main"
      footer={
        <Box sx={styles.twoCol}>
          <Box sx={styles.loanInnerBox}>
            <Typography variant="overline" color="text.secondary">
              TENOR CICILAN
            </Typography>
            <Box sx={styles.tenorInputRow}>
              <Controller
                control={control}
                name="totalTenor"
                render={({ field }) => (
                  <InputBase
                    value={field.value || ""}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "");
                      field.onChange(digits ? Number(digits) : 0);
                    }}
                    inputProps={{
                      inputMode: "numeric",
                      pattern: "[0-9]*",
                    }}
                    sx={styles.tenorInput}
                  />
                )}
              />
              <Typography variant="body2Semibold">Bulan</Typography>
            </Box>
          </Box>
          <Box sx={styles.loanInnerBox}>
            <Typography variant="overline" color="text.secondary">
              SISA ANGSURAN
            </Typography>
            <Typography variant="body2Semibold">
              {formatRupiah(totalLoan)}
            </Typography>
          </Box>
        </Box>
      }
    />
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  twoCol: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 2,
  },
  loanInnerBox: {
    p: 2.5,
    borderRadius: `${radiusTokens.sm}px`,
    bgcolor: "background.paper",
    border: 1,
    borderColor: "category.cicilan.border",
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  tenorInputRow: {
    display: "flex",
    alignItems: "baseline",
    gap: 1,
  },
  tenorInput: {
    width: 40,
    typography: "body1Semibold",
    color: "text.primary",
    "& input": {
      p: 0,
      borderBottom: "1px dashed",
      borderColor: "divider",
    },
  },
});
// #endregion
