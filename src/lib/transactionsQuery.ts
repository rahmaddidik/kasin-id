import type { Pool, PoolClient } from "pg";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import type {
  CategoryGroupKey,
  InputSourceType,
  Transaction,
  TransactionItem,
  TransactionListParams,
  TransactionListResponse,
  TransactionType,
} from "@/types/domain";
import { groupTransactionsByTimeline } from "@/utils/cashflow";
import {
  formatShortMonthYear,
  resolveTransactionDateLabels,
} from "@/utils/dateFormat";

export interface TransactionRow {
  id: string;
  title: string;
  merchant: string | null;
  amount: string;
  type: TransactionType;
  category_group: CategoryGroupKey;
  sub_category: string;
  account_id: string;
  account_name: string;
  target_account_id: string | null;
  target_account_name: string | null;
  source: InputSourceType;
  created_by_name: string | null;
  occurred_at: Date;
  note: string | null;
  receipt_filename: string | null;
  ocr_confidence: number | null;
  is_included_opening_expense: boolean;
  debt_id: string | null;
  planner_id: string | null;
}

export const mapTransactionRow = (
  row: TransactionRow,
  now: Date,
  items?: TransactionItem[],
): Transaction => {
  const occurredAt = row.occurred_at.toISOString();
  return {
    id: row.id,
    title: row.title,
    merchant: row.merchant ?? "",
    amount: Number(row.amount),
    type: row.type,
    categoryGroup: row.category_group,
    subCategory: row.sub_category,
    accountId: row.account_id,
    accountName: row.account_name,
    targetAccountId: row.target_account_id ?? undefined,
    targetAccountName: row.target_account_name ?? undefined,
    source: row.source,
    createdByName: row.created_by_name ?? undefined,
    occurredAt,
    note: row.note ?? undefined,
    receiptFilename: row.receipt_filename ?? undefined,
    ocrConfidence: row.ocr_confidence ?? undefined,
    items: items && items.length > 0 ? items : undefined,
    isIncludedOpeningExpense: row.is_included_opening_expense || undefined,
    debtId: row.debt_id ?? undefined,
    plannerId: row.planner_id ?? undefined,
    ...resolveTransactionDateLabels(occurredAt, now),
  };
};

export async function listHouseholdTransactions(
  pool: Pool,
  householdId: string,
  params: TransactionListParams,
  now = new Date(),
): Promise<TransactionListResponse> {
  const conditions = ["t.household_id = $1"];
  const values: unknown[] = [householdId];

  if (params.categoryGroup && params.categoryGroup !== "all") {
    values.push(params.categoryGroup);
    conditions.push(`t.category_group = $${values.length}`);
  }
  if (params.type && params.type !== "all") {
    values.push(params.type);
    conditions.push(`t.type = $${values.length}`);
  }
  if (params.accountId && params.accountId !== "all") {
    if (!isValidUuid(params.accountId)) {
      return {
        periodLabel: `${formatShortMonthYear(now)} · 0 Tx`,
        totalCount: 0,
        totalIncome: 0,
        totalExpense: 0,
        groups: [],
        items: [],
      };
    }
    values.push(params.accountId);
    conditions.push(`t.account_id = $${values.length}`);
  }
  if (params.source && params.source !== "all") {
    values.push(params.source);
    conditions.push(`t.source = $${values.length}`);
  }
  const search = params.search?.trim();
  if (search) {
    values.push(`%${search}%`);
    const idx = values.length;
    conditions.push(
      `(t.title ILIKE $${idx} OR COALESCE(t.merchant, '') ILIKE $${idx} OR t.sub_category ILIKE $${idx} OR a.name ILIKE $${idx} OR COALESCE(t.note, '') ILIKE $${idx})`,
    );
  }

  const { rows } = await pool.query<TransactionRow>(
    `SELECT t.id, t.title, t.merchant, t.amount::text, t.type,
            t.category_group, t.sub_category, t.account_id, a.name AS account_name,
            t.target_account_id, target.name AS target_account_name,
            t.source, t.occurred_at, t.note, t.receipt_filename, t.ocr_confidence, t.debt_id, t.planner_id,
            creator.fullname AS created_by_name,
            (o.included_opening_expense_id = t.id) AS is_included_opening_expense
     FROM transactions t
     JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
     LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
     LEFT JOIN users creator ON creator.id = t.created_by_user_id
     LEFT JOIN household_onboarding o ON o.household_id = t.household_id AND o.included_opening_expense_id = t.id
     WHERE ${conditions.join(" AND ")}
     ORDER BY t.occurred_at DESC, t.id DESC`,
    values,
  );

  const items = rows.map((row) => mapTransactionRow(row, now));
  const totalIncome = items
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalExpense = items
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  return {
    periodLabel: `${formatShortMonthYear(now)} · ${items.length} Tx`,
    totalCount: items.length,
    totalIncome,
    totalExpense,
    groups: groupTransactionsByTimeline(items, now),
    items,
  };
}

export async function queryHouseholdTransaction(
  client: Pool | PoolClient,
  householdId: string,
  transactionId: string,
  now: Date,
): Promise<Transaction> {
  if (!isValidUuid(transactionId)) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const {
    rows: [row],
  } = await client.query<TransactionRow>(
    `SELECT t.id, t.title, t.merchant, t.amount::text, t.type,
            t.category_group, t.sub_category, t.account_id, a.name AS account_name,
            t.target_account_id, target.name AS target_account_name,
            t.source, t.occurred_at, t.note, t.receipt_filename, t.ocr_confidence, t.debt_id, t.planner_id,
            creator.fullname AS created_by_name,
            (o.included_opening_expense_id = t.id) AS is_included_opening_expense
     FROM transactions t
     JOIN accounts a ON a.household_id = t.household_id AND a.id = t.account_id
     LEFT JOIN accounts target ON target.household_id = t.household_id AND target.id = t.target_account_id
     LEFT JOIN users creator ON creator.id = t.created_by_user_id
     LEFT JOIN household_onboarding o ON o.household_id = t.household_id AND o.included_opening_expense_id = t.id
     WHERE t.household_id = $1 AND t.id = $2`,
    [householdId, transactionId],
  );
  if (!row) {
    throw new LedgerError(404, "Transaksi tidak ditemukan.");
  }

  const { rows: itemRows } = await client.query<{
    name: string;
    qty_label: string;
    amount: string;
  }>(
    `SELECT name, qty_label, amount::text
     FROM transaction_items
     WHERE transaction_id = $1
     ORDER BY sort_order ASC`,
    [transactionId],
  );

  const items: TransactionItem[] = itemRows.map((item) => ({
    name: item.name,
    qtyLabel: item.qty_label,
    amount: Number(item.amount),
  }));

  return mapTransactionRow(row, now, items);
}

export async function readHouseholdTransaction(
  pool: Pool,
  householdId: string,
  transactionId: string,
  now = new Date(),
): Promise<Transaction> {
  return queryHouseholdTransaction(pool, householdId, transactionId, now);
}
