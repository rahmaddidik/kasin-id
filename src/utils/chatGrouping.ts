import type { ChatRoom } from "@/schemas/chat.schema";
import {
  addDays,
  formatDisplayDate,
  formatIsoDate,
  toTimeInputValue,
} from "@/utils/dateFormat";

export type ChatMessageItemData = ChatRoom["messages"][number];

export interface GroupedChatMessage {
  message: ChatMessageItemData;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  isPending: boolean;
  timeLabel: string;
}

export interface ChatDayGroup {
  dateKey: string;
  label: string;
  items: GroupedChatMessage[];
}

const CLUSTER_GAP_MS = 5 * 60 * 1000;

export const formatChatDayLabel = (
  dateKey: string,
  date: Date,
  todayKey: string,
  yesterdayKey: string,
): string => {
  if (dateKey === todayKey) return "Hari ini";
  if (dateKey === yesterdayKey) return "Kemarin";
  return formatDisplayDate(date);
};

const isSameCluster = (
  prev: ChatMessageItemData | undefined,
  curr: ChatMessageItemData,
): boolean => {
  if (!prev) return false;
  if (
    prev.mine !== curr.mine ||
    prev.role !== curr.role ||
    prev.author !== curr.author
  ) {
    return false;
  }
  const prevTime = new Date(prev.createdAt).getTime();
  const currTime = new Date(curr.createdAt).getTime();
  if (Number.isNaN(prevTime) || Number.isNaN(currTime)) return false;
  return Math.abs(currTime - prevTime) <= CLUSTER_GAP_MS;
};

export const groupChatMessages = (
  messages: ChatMessageItemData[],
  pendingMessageId?: string,
  now: Date = new Date(),
): ChatDayGroup[] => {
  if (!messages.length) return [];

  const todayKey = formatIsoDate(now);
  const yesterdayKey = formatIsoDate(addDays(now, -1));
  const groups: ChatDayGroup[] = [];

  for (let i = 0; i < messages.length; i += 1) {
    const curr = messages[i];
    const created = new Date(curr.createdAt);
    const dateKey = formatIsoDate(created);
    const prev = messages[i - 1];
    const next = messages[i + 1];

    const sameDayPrev =
      prev !== undefined && formatIsoDate(new Date(prev.createdAt)) === dateKey;
    const sameDayNext =
      next !== undefined && formatIsoDate(new Date(next.createdAt)) === dateKey;

    const isFirstInGroup = !sameDayPrev || !isSameCluster(prev, curr);
    const isLastInGroup = !sameDayNext || !isSameCluster(curr, next);

    const item: GroupedChatMessage = {
      message: curr,
      isFirstInGroup,
      isLastInGroup,
      isPending: curr.id === pendingMessageId,
      timeLabel: toTimeInputValue(created),
    };

    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.dateKey === dateKey) {
      lastGroup.items.push(item);
    } else {
      groups.push({
        dateKey,
        label: formatChatDayLabel(dateKey, created, todayKey, yesterdayKey),
        items: [item],
      });
    }
  }

  return groups;
};
