import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { readHouseholdMonthlyBudget } from "@/lib/budgetsLedger";
import { resolveHouseholdPeriod } from "@/lib/householdPeriods";
import type { NotificationBudgetAlert } from "@/types/domain";
import { budgetNotificationContent } from "@/utils/notificationFilters";

export function notificationId(key: string) {
  const digest = createHash("md5").update(key).digest("hex");
  return [
    digest.slice(0, 8),
    digest.slice(8, 12),
    digest.slice(12, 16),
    digest.slice(16, 20),
    digest.slice(20),
  ].join("-");
}

export async function refreshFamilyActivity(
  pool: Pool,
  householdId: string,
  userId: string,
  now: Date,
) {
  await pool.query(
    `WITH activity AS (
       SELECT t.created_by_user_id, u.fullname, (t.created_at AT TIME ZONE h.timezone)::date AS activity_day,
         count(*)::int AS activity_count, max(t.created_at) AS latest
       FROM transactions t
       JOIN households h ON h.id=t.household_id
       JOIN users u ON u.id=t.created_by_user_id
       WHERE t.household_id=$1 AND t.created_by_user_id<>$2
         AND t.created_at >= ((($3::timestamptz AT TIME ZONE h.timezone)::date-6)::timestamp AT TIME ZONE h.timezone)
         AND t.created_at <= $3 AND t.sub_category<>'Saldo Awal'
         AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.id=md5($2::uuid::text || ':transaction:' || t.id::text)::uuid)
       GROUP BY t.created_by_user_id,u.fullname,activity_day
     )
     INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at,activity_count)
     SELECT md5($1::uuid::text || ':' || $2::uuid::text || ':family:' || created_by_user_id::text || ':' || activity_day::text)::uuid,
       $1,$2,'system','TX',activity_count::text || ' transaksi baru dari ' || left(fullname,100),
       'Lihat aktivitas keluarga di riwayat transaksi.', '/transactions',latest,activity_count
     FROM activity
     ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,created_at=EXCLUDED.created_at,
       activity_count=EXCLUDED.activity_count,is_read=false,read_at=NULL
     WHERE EXCLUDED.created_at > notifications.created_at
       OR (EXCLUDED.created_at=notifications.created_at AND EXCLUDED.activity_count>notifications.activity_count)`,
    [householdId, userId, now],
  );
}

export async function refreshBudgetAlerts(
  pool: Pool,
  householdId: string,
  userId: string,
  now: Date,
): Promise<NotificationBudgetAlert[]> {
  const budget = await readHouseholdMonthlyBudget(pool, householdId, now);
  const period = await resolveHouseholdPeriod(pool, householdId, now);
  const active: NotificationBudgetAlert[] = [];
  for (const category of budget.categories) {
    const content = budgetNotificationContent(category);
    if (!content) continue;
    const { reached, ...details } = content;
    const id = notificationId(
      `${householdId}:${userId}:budget:${period.startsAt.toISOString()}:${category.key}:${reached ? 100 : 80}`,
    );
    const alert = { id, ...details };
    await pool.query(
      `INSERT INTO notifications (id,household_id,user_id,category,badge_code,title,description,target_href,created_at)
       VALUES ($1,$2,$3,'system','BG',$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      [
        id,
        householdId,
        userId,
        alert.title,
        alert.description,
        alert.targetHref,
        now,
      ],
    );
    if (reached) active.push(alert);
  }
  return active;
}
