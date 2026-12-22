import type { Pool } from "pg";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  NOTIFICATION_HISTORY_PAGE_SIZE,
  RECENT_NOTIFICATION_DAYS,
  RECENT_NOTIFICATION_LIMIT,
} from "@/constants/notifications";
import { readHouseholdDebtOverview } from "@/lib/debtsLedger";
import { isValidUuid, LedgerError } from "@/lib/ledgerErrors";
import {
  notificationId,
  refreshBudgetAlerts,
  refreshFamilyActivity,
} from "@/lib/notificationActivity";
import type {
  NotificationBudgetAlert,
  NotificationCategory,
  NotificationDueReminder,
  NotificationItem,
  NotificationListParams,
  NotificationListResponse,
  NotificationSettings,
} from "@/types/domain";
import { notificationCursor } from "@/utils/notificationFilters";

export async function readNotificationSettings(
  pool: Pool,
  userId: string,
): Promise<NotificationSettings> {
  const {
    rows: [settings],
  } = await pool.query<NotificationSettings>(
    'SELECT due_reminder_h3 AS "dueReminderH3", weekly_ai_summary AS "weeklyAiSummary", family_activity AS "familyActivity", budget_alerts AS "budgetAlerts" FROM notification_settings WHERE user_id = $1',
    [userId],
  );
  return settings ?? { ...DEFAULT_NOTIFICATION_SETTINGS };
}

export async function updateNotificationSettings(
  pool: Pool,
  userId: string,
  payload: Partial<NotificationSettings>,
): Promise<NotificationSettings> {
  const {
    rows: [settings],
  } = await pool.query<NotificationSettings>(
    `INSERT INTO notification_settings (user_id, due_reminder_h3, weekly_ai_summary, family_activity, budget_alerts)
     VALUES ($1, COALESCE($2,true), COALESCE($3,true), COALESCE($4,true), COALESCE($5,true))
     ON CONFLICT (user_id) DO UPDATE SET
       due_reminder_h3 = COALESCE($2,notification_settings.due_reminder_h3),
       weekly_ai_summary = COALESCE($3,notification_settings.weekly_ai_summary),
       family_activity = COALESCE($4,notification_settings.family_activity),
       budget_alerts = COALESCE($5,notification_settings.budget_alerts), updated_at = now()
     RETURNING due_reminder_h3 AS "dueReminderH3", weekly_ai_summary AS "weeklyAiSummary",family_activity AS "familyActivity",budget_alerts AS "budgetAlerts"`,
    [
      userId,
      payload.dueReminderH3 ?? null,
      payload.weeklyAiSummary ?? null,
      payload.familyActivity ?? null,
      payload.budgetAlerts ?? null,
    ],
  );
  return settings;
}

export async function refreshNotifications(
  pool: Pool,
  householdId: string,
  userId: string,
  now = new Date(),
): Promise<{
  dueReminders: NotificationDueReminder[];
  budgetAlerts: NotificationBudgetAlert[];
}> {
  const [
    settings,
    {
      rows: [clock],
    },
  ] = await Promise.all([
    readNotificationSettings(pool, userId),
    pool.query<{ day: string }>(
      "SELECT ($2::timestamptz AT TIME ZONE timezone)::date::text AS day FROM households WHERE id=$1",
      [householdId, now],
    ),
  ]);
  if (!clock) return { dueReminders: [], budgetAlerts: [] };

  await pool.query(
    `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
     SELECT md5($2::uuid::text || ':shared:' || id::text)::uuid, household_id,$2,category,badge_code,title,description,target_href,created_at
     FROM notifications WHERE household_id=$1 AND user_id IS NULL
     ON CONFLICT (id) DO NOTHING`,
    [householdId, userId],
  );

  const [, budgetAlerts, , overview] = await Promise.all([
    settings.familyActivity
      ? refreshFamilyActivity(pool, householdId, userId, now)
      : undefined,
    settings.budgetAlerts
      ? refreshBudgetAlerts(pool, householdId, userId, now)
      : [],
    settings.weeklyAiSummary
      ? pool.query(
          `WITH week AS (
         SELECT date_trunc('week',$3::timestamptz AT TIME ZONE timezone) AS starts_at,timezone FROM households WHERE id=$1
       ), totals AS (
         SELECT week.starts_at, count(t.id) AS tx_count,
           COALESCE(sum(t.amount) FILTER (WHERE t.type='income'),0) AS income,
           COALESCE(sum(t.amount) FILTER (WHERE t.type='expense'),0) AS expense
         FROM week LEFT JOIN transactions t ON t.household_id=$1
           AND t.occurred_at >= (week.starts_at - interval '7 days') AT TIME ZONE week.timezone
           AND t.occurred_at < week.starts_at AT TIME ZONE week.timezone
           AND t.sub_category <> 'Saldo Awal' AND t.type IN ('income','expense')
         GROUP BY week.starts_at
       )
       INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
       SELECT md5($1::uuid::text || ':' || $2::uuid::text || ':week:' || starts_at::text)::uuid,$1,$2,'ai','AI',
         'Ringkasan mingguan Kasin.ID',
         CASE WHEN expense>income THEN 'Pengeluaran minggu lalu melebihi pemasukan. Tinjau budget dan pengeluaran non-prioritas.'
              ELSE 'Pemasukan minggu lalu mencukupi pengeluaran. Tinjau alokasi saving di Analytics.' END,
         '/analytics?period=week',$3
       FROM totals WHERE tx_count>0 ON CONFLICT (id) DO NOTHING`,
          [householdId, userId, now],
        )
      : undefined,
    settings.dueReminderH3
      ? readHouseholdDebtOverview(pool, householdId, now)
      : undefined,
  ]);

  if (!overview) return { dueReminders: [], budgetAlerts };
  const candidates = overview.debts
    .flatMap((debt) => {
      if (debt.remainingPrincipal <= 0 || debt.paidTenor >= debt.totalTenor)
        return [];
      const cycle = debt.paymentCycles?.find((item) => !item.paid);
      if (!cycle?.dueDate) return [];
      const days =
        (Date.parse(cycle.dueDate) - Date.parse(clock.day)) / 86400000;
      return days <= 3 ? [{ debt, cycle }] : [];
    })
    .sort((a, b) =>
      (a.cycle.dueDate ?? "").localeCompare(b.cycle.dueDate ?? ""),
    );
  for (const { debt, cycle } of candidates) {
    await pool.query(
      `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
       VALUES (md5($1::uuid::text || ':' || $2::uuid::text || ':due:' || $3::text || ':' || $4::text)::uuid,$1,$2,'bill','CC',$5,$6,$7,$8)
       ON CONFLICT (id) DO NOTHING`,
      [
        householdId,
        userId,
        debt.id,
        cycle.periodStart,
        debt.name,
        `Jatuh tempo ${cycle.dueLabel}`,
        `/assets?tab=debt&modal=pay-debt&id=${debt.id}`,
        now,
      ],
    );
  }
  return {
    budgetAlerts,
    dueReminders: candidates.map(({ debt, cycle }) => ({
      id: notificationId(
        `${householdId}:${userId}:due:${debt.id}:${cycle.periodStart}`,
      ),
      debtId: debt.id,
      title: debt.name,
      amount: Math.min(debt.monthlyInstallment, debt.remainingPrincipal),
      dueLabel: cycle.dueLabel,
      daysUntilDue:
        (Date.parse(cycle.dueDate ?? clock.day) - Date.parse(clock.day)) /
        86400000,
      accountSubtitle: "Cicilan",
    })),
  };
}

export async function listNotifications(
  pool: Pool,
  householdId: string,
  userId: string,
  input: NotificationCategory | NotificationListParams,
  now = new Date(),
): Promise<NotificationListResponse> {
  const params: NotificationListParams =
    typeof input === "string" ? { category: input } : input;
  const recent = params.view === "recent";
  const { dueReminders, budgetAlerts } =
    params.view === "history"
      ? { dueReminders: [], budgetAlerts: [] }
      : await refreshNotifications(pool, householdId, userId, now);
  const limit = recent
    ? RECENT_NOTIFICATION_LIMIT
    : NOTIFICATION_HISTORY_PAGE_SIZE;
  const [cursorDate, cursorId] = params.cursor?.split("|") ?? [null, null];
  const excludedIds = recent
    ? [...dueReminders, ...budgetAlerts].map((item) => item.id)
    : [];
  const { rows } = await pool.query<NotificationItem>(
    `SELECT n.id,n.category,n.badge_code AS "badgeCode",n.title,n.description,
       to_char(n.created_at AT TIME ZONE h.timezone,'HH24:MI') AS "timestampLabel",
       to_char(n.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
       (n.created_at AT TIME ZONE h.timezone)::date::text AS "dayKey",
       NOT n.is_read AS unread,n.target_href AS "targetHref"
     FROM notifications n JOIN households h ON h.id=n.household_id
     WHERE n.household_id=$1 AND n.user_id=$2
       AND ($3::text='all' OR n.category::text=$3)
       AND ($4::text='all' OR n.is_read=($4='read'))
       AND ($5::text='' OR strpos(lower(n.title || ' ' || n.description),lower($5))>0)
       AND ($6::date IS NULL OR n.created_at >= $6::date::timestamp AT TIME ZONE h.timezone)
       AND ($7::date IS NULL OR n.created_at < ($7::date+1)::timestamp AT TIME ZONE h.timezone)
       AND (NOT $8::boolean OR n.created_at >= ((($9::timestamptz AT TIME ZONE h.timezone)::date - $10::int)::timestamp AT TIME ZONE h.timezone))
       AND ($11::timestamptz IS NULL OR (n.created_at,n.id)<($11::timestamptz,$12::uuid))
       AND NOT(n.id=ANY($13::uuid[]))
       AND (NOT $8::boolean OR NOT(n.badge_code='TX' AND n.activity_count IS NULL AND n.target_href LIKE '/transactions/%'))
     ORDER BY n.created_at DESC,n.id DESC LIMIT $14`,
    [
      householdId,
      userId,
      params.category ?? "all",
      params.readStatus ?? "all",
      params.search?.trim() ?? "",
      params.from ?? null,
      params.to ?? null,
      recent,
      now,
      RECENT_NOTIFICATION_DAYS - 1,
      cursorDate,
      cursorId,
      excludedIds,
      limit + 1,
    ],
  );
  const {
    rows: [count],
  } = await pool.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM notifications WHERE household_id=$1 AND user_id=$2 AND NOT is_read",
    [householdId, userId],
  );
  const items = rows.slice(0, limit);
  const highlight = items.find((item) => item.category === "ai");
  return {
    unreadCount: Number(count.count),
    dueReminder: dueReminders[0] ?? null,
    dueReminders,
    budgetAlerts,
    aiHighlight: highlight
      ? { title: highlight.title, description: highlight.description }
      : null,
    items,
    nextCursor:
      rows.length > limit ? notificationCursor(items[items.length - 1]) : null,
    settings: await readNotificationSettings(pool, userId),
  };
}

export async function markNotificationsRead(
  pool: Pool,
  householdId: string,
  userId: string,
  id?: string,
) {
  if (id && !isValidUuid(id))
    throw new LedgerError(404, "Notifikasi tidak ditemukan.");
  const result = await pool.query(
    `UPDATE notifications SET is_read=true,read_at=COALESCE(read_at,now())
     WHERE household_id=$1 AND user_id=$2 AND ($3::uuid IS NULL OR id=$3)
       AND ($3::uuid IS NOT NULL OR NOT is_read)`,
    [householdId, userId, id ?? null],
  );
  if (id && !result.rowCount)
    throw new LedgerError(404, "Notifikasi tidak ditemukan.");
  return { updated: result.rowCount ?? 0 };
}

export async function recordInsightNotification(
  pool: Pool,
  householdId: string,
  userId: string,
  insight: string,
  engine: "gemini" | "smart-local",
) {
  await pool.query(
    `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href)
     VALUES (md5($1::uuid::text || ':' || $2::uuid::text || ':insight:' || $3::text)::uuid,
       $1,$2,'ai','AI',$4,$3,'/analytics')
     ON CONFLICT (id) DO NOTHING`,
    [
      householdId,
      userId,
      insight,
      engine === "gemini" ? "Insight Gemini" : "Insight Kasin.ID",
    ],
  );
}
