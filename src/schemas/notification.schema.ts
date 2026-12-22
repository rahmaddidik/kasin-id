import { z } from "zod";
import { toDateInputValue } from "@/utils/dateFormat";

const categorySchema = z.enum(["all", "bill", "ai", "system"]);
const readStatusSchema = z.enum(["all", "unread", "read"]);
const cursorSchema = z
  .string()
  .max(120)
  .refine((value) => {
    const [date, id, extra] = value.split("|");
    return (
      extra === undefined &&
      z.iso.datetime({ offset: true }).safeParse(date).success &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id ?? "",
      )
    );
  });

export const notificationListSchema = z
  .object({
    view: z.enum(["recent", "history"]).optional(),
    category: categorySchema.optional(),
    readStatus: readStatusSchema.optional(),
    search: z.string().trim().max(200).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    cursor: cursorSchema.optional(),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "Rentang tanggal tidak valid.",
  });

export const notificationFilterSchema = z
  .object({
    range: z.enum(["seven", "thirty", "custom", "all"]),
    from: z.string(),
    to: z.string(),
    readStatus: readStatusSchema,
  })
  .superRefine((value, ctx) => {
    if (value.range !== "custom") return;
    const from = toDateInputValue(value.from);
    const to = toDateInputValue(value.to);
    if (!from)
      ctx.addIssue({
        code: "custom",
        path: ["from"],
        message: "Pilih tanggal mulai",
      });
    if (!to)
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "Pilih tanggal akhir",
      });
    if (from && to && from > to)
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "Tanggal akhir harus setelah tanggal mulai",
      });
  });

export type NotificationFilterFormData = z.infer<
  typeof notificationFilterSchema
>;

export const notificationSettingsSchema = z
  .strictObject({
    dueReminderH3: z.boolean().optional(),
    weeklyAiSummary: z.boolean().optional(),
    familyActivity: z.boolean().optional(),
    budgetAlerts: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
