import type { NotificationFilterFormData } from "@/schemas/notification.schema";
import type {
  CategoryBudgetDetail,
  NotificationItem,
  NotificationListParams,
} from "@/types/domain";
import {
  addDays,
  formatDisplayDate,
  formatIsoDate,
  formatIsoTimestampWib,
  toDateInputValue,
} from "@/utils/dateFormat";

export function defaultNotificationFilter(
  now: Date,
): NotificationFilterFormData {
  return {
    range: "thirty",
    from: formatIsoTimestampWib(addDays(now, -29)),
    to: formatIsoTimestampWib(now),
    readStatus: "all",
  };
}

export function notificationDateRange(
  filter: NotificationFilterFormData,
  now: Date,
): Pick<NotificationListParams, "from" | "to"> {
  if (filter.range === "all") return {};
  if (filter.range === "custom")
    return {
      from: toDateInputValue(filter.from),
      to: toDateInputValue(filter.to),
    };
  return {
    from: formatIsoDate(addDays(now, filter.range === "seven" ? -6 : -29)),
    to: formatIsoDate(now),
  };
}

export function notificationCursor(item: NotificationItem) {
  return `${item.createdAt}|${item.id}`;
}

export function groupNotifications(items: NotificationItem[], now: Date) {
  const groups = new Map<string, NotificationItem[]>();
  for (const item of items) {
    const group = groups.get(item.dayKey);
    if (group) group.push(item);
    else groups.set(item.dayKey, [item]);
  }
  const today = formatIsoDate(now);
  const yesterday = formatIsoDate(addDays(now, -1));
  return [...groups].map(([key, items]) => ({
    key,
    label:
      key === today
        ? "Hari ini"
        : key === yesterday
          ? "Kemarin"
          : formatDisplayDate(new Date(`${key}T12:00:00+07:00`)),
    items,
  }));
}

export function budgetNotificationContent(
  category: Pick<CategoryBudgetDetail, "key" | "limit" | "spent" | "label">,
) {
  if (
    category.key === "saving" ||
    category.limit <= 0 ||
    category.spent < category.limit * 0.8
  )
    return null;
  const reached = category.spent >= category.limit;
  return {
    reached,
    title: reached
      ? `Budget ${category.label} mencapai batas`
      : `Budget ${category.label} mendekati batas`,
    description: reached
      ? "Tinjau pengeluaran dan alokasi budget bulan ini."
      : "Realisasi sudah mencapai 80% atau lebih.",
    targetHref: "/budget",
  };
}
