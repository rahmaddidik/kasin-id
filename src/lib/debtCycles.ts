import type { Pool, PoolClient } from "pg";
import {
  formatHouseholdPeriodLabel,
  type HouseholdPeriodBounds,
  resolveHouseholdPeriod,
} from "@/lib/householdPeriods";
import type { DebtCategory, DebtItem, DebtPaymentCycle } from "@/types/domain";

export interface DebtRow {
  id: string;
  name: string;
  category: DebtCategory;
  monthly_installment: string;
  paid_tenor: number;
  total_tenor: number;
  remaining_principal: string;
  due_day: number;
  default_account_id: string | null;
  auto_sync_budget: boolean;
  paid_through_period_id: string | null;
  first_due_month: string | null;
  status: "active" | "paid_off" | "archived";
}

export interface PaymentRow {
  debt_id: string;
  budget_period_id: string | null;
  cycle_year: number;
  cycle_month: number;
}

export const DEBT_COLUMNS = `id, name, category, monthly_installment::text, paid_tenor,
  total_tenor, remaining_principal::text, due_day, default_account_id, auto_sync_budget, paid_through_period_id, first_due_month, status`;

export function localDateParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}

export function billingMonth(period: HouseholdPeriodBounds) {
  return localDateParts(period.startsAt, period.timezone);
}

export function dueDate(period: HouseholdPeriodBounds, dueDay: number): Date {
  const { year, month, day } = billingMonth(period);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (Math.min(dueDay, lastDay) < day)
    start.setUTCMonth(start.getUTCMonth() + 1);
  const last = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
  ).getUTCDate();
  start.setUTCDate(Math.min(dueDay, last));
  return start;
}

export function matchesCycle(
  payment: PaymentRow,
  period: HouseholdPeriodBounds,
): boolean {
  if (payment.budget_period_id)
    return payment.budget_period_id === period.periodId;
  const { year, month } = billingMonth(period);
  return payment.cycle_year === year && payment.cycle_month === month;
}

export function isPeriodMarkedPaid(
  debt: Pick<DebtRow, "paid_through_period_id">,
  period: HouseholdPeriodBounds,
): boolean {
  return Boolean(
    debt.paid_through_period_id &&
      period.periodId &&
      debt.paid_through_period_id === period.periodId,
  );
}

export function dueMonthKey(
  period: HouseholdPeriodBounds,
  dueDay: number,
): string {
  return dueDate(period, dueDay).toISOString().slice(0, 7);
}

export function isPeriodBeforeFirstDue(
  debt: Pick<DebtRow, "first_due_month" | "due_day">,
  period: HouseholdPeriodBounds,
): boolean {
  return Boolean(
    debt.first_due_month &&
      dueMonthKey(period, debt.due_day) < debt.first_due_month,
  );
}

export function dueDateFromMonthKey(monthKey: string, dueDay: number): Date {
  const [year, month] = monthKey.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1, Math.min(dueDay, lastDay)));
}

export function formatDueLabel(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function mapDebt(
  row: DebtRow,
  periods: HouseholdPeriodBounds[],
  payments: PaymentRow[],
): DebtItem {
  const currentPeriodBeforeStart = isPeriodBeforeFirstDue(row, periods[0]);
  const cycles: DebtPaymentCycle[] = periods.flatMap((period, index) => {
    if (isPeriodBeforeFirstDue(row, period)) return [];
    const paidByPayment = payments.some(
      (payment) => payment.debt_id === row.id && matchesCycle(payment, period),
    );
    const targetDueDate = dueDate(period, row.due_day);
    return [
      {
        value: index === 0 ? "current_month" : "next_cycle",
        label: formatHouseholdPeriodLabel(period.startsAt, period.endsAt),
        periodStart: period.startsAt.toISOString(),
        dueDate: targetDueDate.toISOString().slice(0, 10),
        paid: paidByPayment || isPeriodMarkedPaid(row, period),
        dueLabel: formatDueLabel(targetDueDate),
      },
    ];
  });
  const currentCycle = cycles.find((cycle) => cycle.value === "current_month");
  const currentPeriodPaidByPayment = payments.some(
    (payment) =>
      payment.debt_id === row.id && matchesCycle(payment, periods[0]),
  );
  const fallbackDueDate = row.first_due_month
    ? dueDateFromMonthKey(row.first_due_month, row.due_day)
    : dueDate(periods[1], row.due_day);
  const fallbackDueDateIso = fallbackDueDate.toISOString().slice(0, 10);
  const fallbackDueLabel = formatDueLabel(fallbackDueDate);
  const activeCycle =
    cycles.find((cycle) => !cycle.paid) ?? cycles[cycles.length - 1];
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    monthlyInstallment: Number(row.monthly_installment),
    paidTenor: row.paid_tenor,
    totalTenor: row.total_tenor,
    remainingPrincipal: Number(row.remaining_principal),
    dueDay: row.due_day,
    dueDate: activeCycle?.dueDate ?? fallbackDueDateIso,
    defaultAccountId: row.default_account_id ?? "",
    autoSyncBudget: row.auto_sync_budget,
    paymentCycles: cycles,
    hasPayments: payments.some((payment) => payment.debt_id === row.id),
    currentPeriodPaid: currentCycle?.paid ?? false,
    currentPeriodPaidByPayment,
    firstDueMonth: row.first_due_month ?? undefined,
    currentPeriodBeforeStart,
    dueLabel: activeCycle?.dueLabel ?? fallbackDueLabel,
  };
}

export async function readCycles(
  client: Pool | PoolClient,
  householdId: string,
  now: Date,
) {
  const current = await resolveHouseholdPeriod(client, householdId, now);
  const next = await resolveHouseholdPeriod(
    client,
    householdId,
    current.endsAt,
  );
  return [current, next];
}

export async function deleteDebtCycleDueNotifications(
  client: PoolClient,
  householdId: string,
  debtId: string,
  periodStartIso: string,
): Promise<void> {
  await client.query(
    `DELETE FROM notifications
     WHERE household_id = $1
       AND user_id IS NOT NULL
       AND category = 'bill'
       AND badge_code = 'CC'
       AND id = md5($1::uuid::text || ':' || user_id::text || ':due:' || $2::text || ':' || $3::text)::uuid`,
    [householdId, debtId, periodStartIso],
  );
}

export async function markDebtCycleDueNotificationsRead(
  client: PoolClient,
  householdId: string,
  debtId: string,
  periodStartIso: string,
): Promise<void> {
  await client.query(
    `UPDATE notifications
     SET is_read = true, read_at = COALESCE(read_at, now())
     WHERE household_id = $1
       AND user_id IS NOT NULL
       AND category = 'bill'
       AND badge_code = 'CC'
       AND id = md5($1::uuid::text || ':' || user_id::text || ':due:' || $2::text || ':' || $3::text)::uuid
       AND NOT is_read`,
    [householdId, debtId, periodStartIso],
  );
}
