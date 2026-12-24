import {
  CHAT_TOOL_STATUS_LABELS,
  simulationArgsSchema,
} from "./chatToolDeclarations";
import type { ChatToolResult } from "./chatTools";

export function runSimulation(rawArgs: unknown): ChatToolResult {
  const args = simulationArgsSchema.parse(rawArgs ?? {});
  const round = (n: number) => Math.round(n);

  if (args.scenario === "savings_goal") {
    const target = round(args.targetAmount ?? 0);
    const saved = round(args.currentSaved ?? 0);
    const remaining = Math.max(0, target - saved);
    const months = args.months ?? 12;
    const monthlyNeeded =
      months > 0 ? Math.ceil(remaining / months) : remaining;
    const monthlySurplus = round(
      args.monthlySurplus ??
        (args.monthlyIncome !== undefined && args.monthlyExpense !== undefined
          ? args.monthlyIncome - args.monthlyExpense
          : 0),
    );
    const buffer =
      args.monthlySurplus !== undefined ||
      (args.monthlyIncome !== undefined && args.monthlyExpense !== undefined)
        ? monthlySurplus - monthlyNeeded
        : null;
    return {
      statusLabel: CHAT_TOOL_STATUS_LABELS.run_financial_simulation,
      usedLedgerData: false,
      data: {
        isSimulation: true,
        scenario: args.scenario,
        targetAmount: target,
        currentSaved: saved,
        remainingTarget: remaining,
        months,
        requiredMonthlyDeposit: monthlyNeeded,
        monthlySurplusUsed: buffer !== null ? monthlySurplus : undefined,
        remainingSurplusAfterDeposit: buffer,
      },
    };
  }

  if (args.scenario === "budget_change") {
    const currentLimit = round(args.currentBudgetLimit ?? 0);
    const proposedLimit = round(args.proposedBudgetLimit ?? 0);
    const currentSpent = round(args.currentSpent ?? 0);
    return {
      statusLabel: CHAT_TOOL_STATUS_LABELS.run_financial_simulation,
      usedLedgerData: false,
      data: {
        isSimulation: true,
        scenario: args.scenario,
        currentLimit,
        proposedLimit,
        deltaLimit: proposedLimit - currentLimit,
        currentSpent,
        projectedRemaining: proposedLimit - currentSpent,
      },
    };
  }

  if (args.scenario === "expense_reduction") {
    const expense = round(args.monthlyExpense ?? 0);
    const pct = args.reductionPercent ?? 0;
    const monthlySavings = Math.round((expense * pct) / 100);
    const remainingToGoal = Math.max(
      0,
      round((args.targetAmount ?? 0) - (args.currentSaved ?? 0)),
    );
    const baseSurplus = Math.max(0, round(args.monthlySurplus ?? 0));
    const newMonthlySavingCapacity = baseSurplus + monthlySavings;
    return {
      statusLabel: CHAT_TOOL_STATUS_LABELS.run_financial_simulation,
      usedLedgerData: false,
      data: {
        isSimulation: true,
        scenario: args.scenario,
        monthlyExpense: expense,
        reductionPercent: pct,
        monthlySavingsFromReduction: monthlySavings,
        newMonthlySavingCapacity,
        estimatedMonthsToTarget:
          remainingToGoal > 0 && newMonthlySavingCapacity > 0
            ? Math.ceil(remainingToGoal / newMonthlySavingCapacity)
            : null,
      },
    };
  }

  if (args.scenario === "debt_vs_emergency") {
    const extra = round(args.extraMonthlyCash ?? 0);
    const debt = round(args.debtRemaining ?? 0);
    const efTarget = round(args.emergencyFundTarget ?? 0);
    const efCurrent = round(args.emergencyFundCurrent ?? 0);
    const efGap = Math.max(0, efTarget - efCurrent);
    const installment = round(args.monthlyInstallment ?? 0);
    const splitHalf = Math.round(extra / 2);
    return {
      statusLabel: CHAT_TOOL_STATUS_LABELS.run_financial_simulation,
      usedLedgerData: false,
      data: {
        isSimulation: true,
        scenario: args.scenario,
        extraMonthlyCash: extra,
        emergencyFundGap: efGap,
        debtRemaining: debt,
        monthsToFillEmergencyAllIn: extra > 0 ? Math.ceil(efGap / extra) : null,
        monthsToPayDebtWithExtra:
          installment + extra > 0
            ? Math.ceil(debt / (installment + extra))
            : null,
        balancedSplitMonthly: splitHalf,
      },
    };
  }

  const income = round(args.monthlyIncome ?? 0);
  const expense = round(args.monthlyExpense ?? 0);
  return {
    statusLabel: CHAT_TOOL_STATUS_LABELS.run_financial_simulation,
    usedLedgerData: false,
    data: {
      isSimulation: true,
      scenario: args.scenario,
      monthlyIncome: income,
      monthlyExpense: expense,
      monthlySurplus: income - expense,
      annualSurplusEstimate: (income - expense) * 12,
    },
  };
}
