import {
  NOTIFICATION_HISTORY_PAGE_SIZE,
  RECENT_NOTIFICATION_DAYS,
  RECENT_NOTIFICATION_LIMIT,
} from "@/constants/notifications";
import { ledgerStore } from "@/data/ledger.mock";
import type {
  NotificationBudgetAlert,
  NotificationDueReminder,
  NotificationItem,
  NotificationListParams,
  NotificationListResponse,
  NotificationSettings,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  addDays,
  formatDisplayTime,
  formatIsoDate,
  formatMonthKey,
  getReferenceNow,
} from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import {
  budgetNotificationContent,
  notificationCursor,
} from "@/utils/notificationFilters";
import { apiClient } from "./apiClient";
import { budgetService } from "./budget.service";

function recordMockNotification(
  item: Omit<
    NotificationItem,
    "createdAt" | "dayKey" | "timestampLabel" | "unread"
  >,
) {
  if (ledgerStore.notifications.some((existing) => existing.id === item.id))
    return;
  const now = getReferenceNow();
  ledgerStore.notifications.unshift({
    ...item,
    createdAt: now.toISOString(),
    dayKey: formatIsoDate(now),
    timestampLabel: formatDisplayTime(now),
    unread: true,
  });
}

async function refreshMockAttention(mode: WorkspaceMode) {
  const settings = ledgerStore.notificationSettings;
  const debt = ledgerStore.debts.find(
    (item) =>
      item.id === "debt-kpr" &&
      item.remainingPrincipal > 0 &&
      item.paidTenor < item.totalTenor &&
      !item.currentPeriodPaid &&
      (!item.firstDueMonth ||
        item.firstDueMonth <= formatMonthKey(getReferenceNow())) &&
      !ledgerStore.transactions.some((tx) => tx.debtId === item.id),
  );
  const dueReminders: NotificationDueReminder[] =
    settings.dueReminderH3 && debt
      ? [
          {
            id: "due-kpr",
            debtId: debt.id,
            title: debt.name,
            amount: Math.min(debt.remainingPrincipal, debt.monthlyInstallment),
            dueLabel: debt.dueLabel,
            accountSubtitle: "Cicilan",
          },
        ]
      : [];
  for (const reminder of dueReminders)
    recordMockNotification({
      id: reminder.id,
      category: "bill",
      badgeCode: "CC",
      title: reminder.title,
      description: `Jatuh tempo ${reminder.dueLabel}`,
      targetHref: `/assets?tab=debt&modal=pay-debt&id=${reminder.debtId}`,
    });
  const budgetAlerts: NotificationBudgetAlert[] = [];
  if (settings.budgetAlerts) {
    const budget = await budgetService.getMonthlyBudget(mode);
    for (const category of budget.categories) {
      const content = budgetNotificationContent(category);
      if (!content) continue;
      const { reached, ...details } = content;
      const alert = {
        id: `budget-${budget.periodLabel}-${category.key}-${reached ? 100 : 80}`,
        ...details,
      };
      recordMockNotification({ ...alert, category: "system", badgeCode: "BG" });
      if (reached) budgetAlerts.push(alert);
    }
  }
  return { dueReminders, budgetAlerts };
}

export const notificationService = {
  list: async (
    params: NotificationListParams = {},
    mode: WorkspaceMode = "household",
  ): Promise<NotificationListResponse> => {
    if (canUseMock(mode)) {
      const settings = { ...ledgerStore.notificationSettings };
      const { dueReminders, budgetAlerts } =
        params.view === "history"
          ? { dueReminders: [], budgetAlerts: [] }
          : await refreshMockAttention(mode);
      const excludedIds =
        params.view === "recent"
          ? new Set([...dueReminders, ...budgetAlerts].map((item) => item.id))
          : new Set<string>();
      const unreadCount = ledgerStore.notifications.filter(
        (item) => item.unread,
      ).length;
      const recent = params.view === "recent";
      const limit = recent
        ? RECENT_NOTIFICATION_LIMIT
        : NOTIFICATION_HISTORY_PAGE_SIZE;
      const earliest = formatIsoDate(
        addDays(getReferenceNow(), 1 - RECENT_NOTIFICATION_DAYS),
      );
      const query = params.search?.trim().toLowerCase() ?? "";
      const sorted = [...ledgerStore.notifications].sort(
        (a, b) =>
          Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
          b.id.localeCompare(a.id),
      );
      const filtered = sorted.filter(
        (item) =>
          !excludedIds.has(item.id) &&
          (!params.category ||
            params.category === "all" ||
            item.category === params.category) &&
          (!params.readStatus ||
            params.readStatus === "all" ||
            item.unread === (params.readStatus === "unread")) &&
          (!params.from || item.dayKey >= params.from) &&
          (!params.to || item.dayKey <= params.to) &&
          (!recent || item.dayKey >= earliest) &&
          `${item.title} ${item.description}`.toLowerCase().includes(query),
      );
      const cursorIndex = params.cursor
        ? filtered.findIndex(
            (item) => notificationCursor(item) === params.cursor,
          )
        : -1;
      const page = filtered.slice(cursorIndex + 1, cursorIndex + 1 + limit + 1);
      const items = page.slice(0, limit);
      const highlight = items.find((item) => item.category === "ai");
      return {
        unreadCount,
        dueReminder: dueReminders[0] ?? null,
        dueReminders,
        budgetAlerts,
        aiHighlight: highlight
          ? { title: highlight.title, description: highlight.description }
          : null,
        items,
        nextCursor:
          page.length > limit
            ? notificationCursor(items[items.length - 1])
            : null,
        settings,
      };
    }

    const response = await apiClient.get<NotificationListResponse>(
      "/api/v1/notifications",
      { baseURL: "/", params },
    );
    return response.data;
  },

  getSettings: async (
    mode: WorkspaceMode = "household",
  ): Promise<NotificationSettings> => {
    if (canUseMock(mode)) return { ...ledgerStore.notificationSettings };
    return (
      await apiClient.get<NotificationSettings>(
        "/api/v1/notifications/settings",
        { baseURL: "/" },
      )
    ).data;
  },

  markAllRead: async (
    mode: WorkspaceMode = "household",
  ): Promise<{ updated: number }> => {
    if (canUseMock(mode)) {
      let updated = 0;
      for (const item of ledgerStore.notifications) {
        if (item.unread) {
          item.unread = false;
          updated += 1;
        }
      }
      return { updated };
    }

    const response = await apiClient.post<{ updated: number }>(
      "/api/v1/notifications/mark-all-read",
      undefined,
      { baseURL: "/" },
    );
    return response.data;
  },

  markOneRead: async (
    id: string,
    mode: WorkspaceMode = "household",
  ): Promise<void> => {
    if (canUseMock(mode)) {
      const found = ledgerStore.notifications.find((item) => item.id === id);
      if (found) {
        found.unread = false;
      }
      return;
    }

    await apiClient.post(`/api/v1/notifications/${id}/read`, undefined, {
      baseURL: "/",
    });
  },

  updateSettings: async (
    payload: Partial<NotificationSettings>,
    mode: WorkspaceMode = "household",
  ): Promise<NotificationSettings> => {
    if (canUseMock(mode)) {
      ledgerStore.notificationSettings = {
        ...ledgerStore.notificationSettings,
        ...payload,
      };
      return { ...ledgerStore.notificationSettings };
    }

    const response = await apiClient.patch<NotificationSettings>(
      "/api/v1/notifications/settings",
      payload,
      { baseURL: "/" },
    );
    return response.data;
  },
};
