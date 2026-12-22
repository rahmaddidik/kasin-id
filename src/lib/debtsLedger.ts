import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { DEBT_CATEGORY_LABELS } from "@/constants/categories";
import {
  billingMonth,
  DEBT_COLUMNS,
  type DebtRow,
  deleteDebtCycleDueNotifications,
  isPeriodBeforeFirstDue,
  isPeriodMarkedPaid,
  mapDebt,
  markDebtCycleDueNotificationsRead,
  matchesCycle,
  type PaymentRow,
  readCycles,
} from "@/lib/debtCycles";
import {
  ensureHouseholdPeriod,
  formatHouseholdPeriodLabel,
} from "@/lib/householdPeriods";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import { queryHouseholdTransaction } from "@/lib/transactionsQuery";
import type { DebtFormData, PayDebtFormData } from "@/schemas/asset.schema";
import type {
  DebtItem,
  DebtOverviewResponse,
  Transaction,
} from "@/types/domain";

export async function readHouseholdDebtOverview(
  pool: Pool,
  householdId: string,
  now = new Date(),
): Promise<DebtOverviewResponse> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const periods = await readCycles(client, householdId, now);
    const debtsResult = await client.query<DebtRow>(
      `SELECT ${DEBT_COLUMNS} FROM debts WHERE household_id = $1 AND status <> 'archived' ORDER BY created_at, id`,
      [householdId],
    );
    const paymentsResult = await client.query<PaymentRow>(
      `SELECT debt_id, budget_period_id, cycle_year, cycle_month FROM debt_payments WHERE household_id = $1`,
      [householdId],
    );
    const incomeResult = await client.query<{ income: string }>(
      `SELECT COALESCE(sum(amount), 0)::text AS income FROM transactions WHERE household_id = $1 AND type = 'income' AND occurred_at >= $2 AND occurred_at < $3 AND occurred_at <= $4 AND sub_category <> 'Saldo Awal'`,
      [householdId, periods[0].startsAt, periods[0].endsAt, now],
    );
    const debts = debtsResult.rows.map((row) =>
      mapDebt(row, periods, paymentsResult.rows),
    );
    const active = debts.filter(
      (debt) => debt.paidTenor < debt.totalTenor && debt.remainingPrincipal > 0,
    );
    const totalRemainingDebt = active.reduce(
      (total, debt) => total + debt.remainingPrincipal,
      0,
    );
    const totalMonthlyInstallment = active.reduce(
      (total, debt) => total + debt.monthlyInstallment,
      0,
    );
    const monthlyIncome = Number(incomeResult.rows[0].income);
    const upcomingDue =
      active
        .filter((debt) => debt.paymentCycles?.some((cycle) => !cycle.paid))
        .sort((left, right) => {
          const leftDue =
            left.paymentCycles?.find((cycle) => !cycle.paid)?.dueDate ?? "";
          const rightDue =
            right.paymentCycles?.find((cycle) => !cycle.paid)?.dueDate ?? "";
          return leftDue.localeCompare(rightDue);
        })[0] ?? null;
    await client.query("COMMIT");
    return {
      debts,
      totalRemainingDebt,
      totalMonthlyInstallment,
      monthlyIncome,
      dtiRatioPercent:
        monthlyIncome > 0
          ? Number(((totalMonthlyInstallment / monthlyIncome) * 100).toFixed(1))
          : 0,
      upcomingDue,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function createHouseholdDebt(
  pool: Pool,
  householdId: string,
  payload: DebtFormData,
  now = new Date(),
): Promise<DebtItem> {
  if (!isValidUuid(payload.defaultAccountId))
    throw new LedgerError(404, "Rekening tidak ditemukan.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const currentPeriod = await ensureHouseholdPeriod(client, householdId, now);
    const firstDueMonth = payload.firstDueMonth ?? null;
    const startsAfterCurrent = isPeriodBeforeFirstDue(
      { first_due_month: firstDueMonth, due_day: payload.dueDay },
      currentPeriod,
    );
    const paidThroughPeriodId =
      !startsAfterCurrent && payload.currentPeriodPaid
        ? currentPeriod.periodId
        : null;
    const account = await client.query(
      `SELECT id FROM accounts WHERE household_id = $1 AND id = $2 AND archived_at IS NULL FOR UPDATE`,
      [householdId, payload.defaultAccountId],
    );
    if (!account.rowCount)
      throw new LedgerError(404, "Rekening tidak ditemukan.");
    const {
      rows: [row],
    } = await client.query<DebtRow>(
      `INSERT INTO debts (id, household_id, name, category, monthly_installment, total_tenor, remaining_principal, due_day, default_account_id, auto_sync_budget, created_at, paid_tenor, paid_through_period_id, first_due_month)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING ${DEBT_COLUMNS}`,
      [
        randomUUID(),
        householdId,
        payload.name,
        payload.category,
        payload.monthlyInstallment,
        payload.totalTenor,
        payload.monthlyInstallment *
          (payload.totalTenor - (payload.paidTenor ?? 0)),
        payload.dueDay,
        payload.defaultAccountId,
        payload.autoSyncBudget,
        now,
        payload.paidTenor ?? 0,
        paidThroughPeriodId,
        firstDueMonth,
      ],
    );
    const periods = await readCycles(client, householdId, now);
    await client.query("COMMIT");
    return mapDebt(row, periods, []);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function updateHouseholdDebt(
  pool: Pool,
  householdId: string,
  debtId: string,
  payload: DebtFormData,
  now = new Date(),
): Promise<DebtItem> {
  if (!isValidUuid(debtId) || !isValidUuid(payload.defaultAccountId)) {
    throw new LedgerError(404, "Cicilan atau rekening tidak ditemukan.");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const currentPeriod = await ensureHouseholdPeriod(client, householdId, now);
    const {
      rows: [existing],
    } = await client.query<DebtRow>(
      `SELECT ${DEBT_COLUMNS} FROM debts WHERE household_id = $1 AND id = $2 AND status <> 'archived' FOR UPDATE`,
      [householdId, debtId],
    );
    if (!existing) throw new LedgerError(404, "Cicilan tidak ditemukan.");
    const { rows: payments } = await client.query<PaymentRow>(
      "SELECT debt_id, budget_period_id, cycle_year, cycle_month FROM debt_payments WHERE household_id = $1 AND debt_id = $2",
      [householdId, debtId],
    );
    const paidTenor = payload.paidTenor ?? existing.paid_tenor;
    if (payments.length > 0 && paidTenor !== existing.paid_tenor) {
      throw new LedgerError(
        409,
        "Tenor terbayar sudah tercatat. Muat ulang jadwal cicilan.",
      );
    }
    if (
      payments.length > 0 &&
      payload.firstDueMonth !== undefined &&
      payload.firstDueMonth !== (existing.first_due_month ?? undefined)
    ) {
      throw new LedgerError(
        409,
        "Bulan mulai tagihan tidak dapat diubah setelah ada pembayaran.",
      );
    }
    const firstDueMonth =
      payload.firstDueMonth === undefined
        ? existing.first_due_month
        : payload.firstDueMonth;
    const startsAfterCurrent = isPeriodBeforeFirstDue(
      { first_due_month: firstDueMonth, due_day: payload.dueDay },
      currentPeriod,
    );
    const paidByPaymentCurrent = payments.some((payment) =>
      matchesCycle(payment, currentPeriod),
    );
    const paidThroughPeriodId = startsAfterCurrent
      ? existing.paid_through_period_id === currentPeriod.periodId
        ? null
        : existing.paid_through_period_id
      : payload.currentPeriodPaid === undefined
        ? existing.paid_through_period_id
        : payload.currentPeriodPaid
          ? paidByPaymentCurrent
            ? existing.paid_through_period_id
            : currentPeriod.periodId
          : existing.paid_through_period_id === currentPeriod.periodId
            ? null
            : existing.paid_through_period_id;
    if (paidTenor > payload.totalTenor) {
      throw new LedgerError(
        400,
        "Total tenor tidak boleh kurang dari tenor terbayar.",
      );
    }
    const account = await client.query(
      "SELECT id FROM accounts WHERE household_id = $1 AND id = $2 AND archived_at IS NULL FOR UPDATE",
      [householdId, payload.defaultAccountId],
    );
    if (!account.rowCount)
      throw new LedgerError(404, "Rekening tidak ditemukan.");
    const termsChanged =
      payload.monthlyInstallment !== Number(existing.monthly_installment) ||
      payload.totalTenor !== existing.total_tenor ||
      paidTenor !== existing.paid_tenor;
    const remaining = termsChanged
      ? payload.monthlyInstallment * (payload.totalTenor - paidTenor)
      : Number(existing.remaining_principal);
    const {
      rows: [updated],
    } = await client.query<DebtRow>(
      `UPDATE debts SET name = $3, category = $4, monthly_installment = $5,
       total_tenor = $6, paid_tenor = $7, remaining_principal = $8, due_day = $9,
       default_account_id = $10, auto_sync_budget = $11, status = $12, paid_through_period_id = $13, first_due_month = $14, updated_at = now()
       WHERE household_id = $1 AND id = $2 RETURNING ${DEBT_COLUMNS}`,
      [
        householdId,
        debtId,
        payload.name,
        payload.category,
        payload.monthlyInstallment,
        payload.totalTenor,
        paidTenor,
        remaining,
        payload.dueDay,
        payload.defaultAccountId,
        payload.autoSyncBudget,
        remaining === 0 ? "paid_off" : "active",
        paidThroughPeriodId,
        firstDueMonth,
      ],
    );
    if (startsAfterCurrent || paidThroughPeriodId === currentPeriod.periodId) {
      await deleteDebtCycleDueNotifications(
        client,
        householdId,
        debtId,
        currentPeriod.startsAt.toISOString(),
      );
    }
    const periods = await readCycles(client, householdId, now);
    await client.query("COMMIT");
    return mapDebt(updated, periods, payments);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function archiveHouseholdDebt(
  pool: Pool,
  householdId: string,
  debtId: string,
): Promise<{ id: string }> {
  if (!isValidUuid(debtId))
    throw new LedgerError(404, "Cicilan tidak ditemukan.");
  const { rowCount } = await pool.query(
    "UPDATE debts SET status = 'archived', updated_at = now() WHERE household_id = $1 AND id = $2",
    [householdId, debtId],
  );
  if (!rowCount) throw new LedgerError(404, "Cicilan tidak ditemukan.");
  return { id: debtId };
}

export async function payHouseholdDebt(
  pool: Pool,
  householdId: string,
  userId: string,
  debtId: string,
  payload: PayDebtFormData,
  now = new Date(),
): Promise<{ debt: DebtItem; transaction: Transaction }> {
  if (!isValidUuid(debtId) || !isValidUuid(payload.accountId))
    throw new LedgerError(404, "Cicilan atau rekening tidak ditemukan.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await ensureHouseholdPeriod(client, householdId, now);
    const {
      rows: [debt],
    } = await client.query<DebtRow>(
      `SELECT ${DEBT_COLUMNS} FROM debts WHERE household_id = $1 AND id = $2 AND status <> 'archived' FOR UPDATE`,
      [householdId, debtId],
    );
    if (!debt) throw new LedgerError(404, "Cicilan tidak ditemukan.");
    const period =
      payload.cycleMode === "next_cycle"
        ? await ensureHouseholdPeriod(client, householdId, current.endsAt)
        : current;
    if (
      payload.periodStart &&
      payload.periodStart !== period.startsAt.toISOString()
    )
      throw new LedgerError(
        409,
        "Periode budget sudah berubah. Buka ulang pembayaran.",
      );
    const { rows: payments } = await client.query<PaymentRow>(
      `SELECT debt_id, budget_period_id, cycle_year, cycle_month FROM debt_payments WHERE household_id = $1 AND debt_id = $2`,
      [householdId, debtId],
    );
    if (isPeriodBeforeFirstDue(debt, period))
      throw new LedgerError(409, "Cicilan belum dimulai pada periode ini.");
    if (
      payments.some((payment) => matchesCycle(payment, period)) ||
      isPeriodMarkedPaid(debt, period)
    )
      throw new LedgerError(409, "Cicilan untuk periode ini sudah dibayar.");
    if (
      debt.status !== "active" ||
      debt.paid_tenor >= debt.total_tenor ||
      Number(debt.remaining_principal) <= 0
    )
      throw new LedgerError(409, "Cicilan sudah lunas.");
    const {
      rows: [account],
    } = await client.query<{ id: string; name: string; balance: string }>(
      `SELECT id, name, balance::text FROM accounts WHERE household_id = $1 AND id = $2 AND archived_at IS NULL FOR UPDATE`,
      [householdId, payload.accountId],
    );
    if (!account) throw new LedgerError(404, "Rekening tidak ditemukan.");
    const amount = Math.min(
      Number(debt.monthly_installment),
      Number(debt.remaining_principal),
    );
    if (Number(account.balance) < amount)
      throw new LedgerError(400, `Saldo ${account.name} tidak mencukupi.`);
    const txId = randomUUID();
    const tenor = debt.paid_tenor + 1;
    const remaining = Number(debt.remaining_principal) - amount;
    const { year, month } = billingMonth(period);
    const note = `Angsuran tenor ${tenor}/${debt.total_tenor} · Budget ${formatHouseholdPeriodLabel(period.startsAt, period.endsAt)}`;
    await client.query(
      `UPDATE accounts SET balance = balance - $3, updated_at = now() WHERE household_id = $1 AND id = $2`,
      [householdId, account.id, amount],
    );
    await client.query(
      `INSERT INTO transactions (id, household_id, created_by_user_id, type, category_group, sub_category, title, merchant, amount, account_id, debt_id, source, occurred_at, note)
       VALUES ($1,$2,$3,'expense','cicilan',$4,$5,$6,$7,$8,$9,'manual',$10,$11)`,
      [
        txId,
        householdId,
        userId,
        DEBT_CATEGORY_LABELS[debt.category],
        `Bayar ${debt.name}`,
        debt.name,
        amount,
        account.id,
        debt.id,
        now,
        note,
      ],
    );
    await client.query(
      `INSERT INTO debt_payments (id, household_id, debt_id, transaction_id, cycle_year, cycle_month, tenor_number, amount, paid_at, budget_period_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        randomUUID(),
        householdId,
        debt.id,
        txId,
        year,
        month,
        tenor,
        amount,
        now,
        period.periodId,
      ],
    );
    await markDebtCycleDueNotificationsRead(
      client,
      householdId,
      debt.id,
      period.startsAt.toISOString(),
    );
    const {
      rows: [updated],
    } = await client.query<DebtRow>(
      `UPDATE debts SET paid_tenor = $3, remaining_principal = $4, status = $5, updated_at = now() WHERE household_id = $1 AND id = $2 RETURNING ${DEBT_COLUMNS}`,
      [
        householdId,
        debt.id,
        tenor,
        remaining,
        remaining === 0 || tenor === debt.total_tenor ? "paid_off" : "active",
      ],
    );
    const transaction = await queryHouseholdTransaction(
      client,
      householdId,
      txId,
      now,
    );
    const periods = await readCycles(client, householdId, now);
    const mapped = mapDebt(updated, periods, [
      ...payments,
      {
        debt_id: debtId,
        budget_period_id: period.periodId,
        cycle_year: year,
        cycle_month: month,
      },
    ]);
    await client.query("COMMIT");
    return { debt: mapped, transaction };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
