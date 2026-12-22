import { z } from "zod";

export const householdSettingsSchema = z.object({
  householdName: z
    .string()
    .trim()
    .min(2, "Nama rumah tangga minimal 2 karakter")
    .max(120),
  estimatedMonthlyIncome: z
    .string()
    .refine(
      (value) =>
        value === "" ||
        (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))),
      "Pendapatan harus berupa rupiah bulat",
    ),
  cutoffDay: z
    .string()
    .regex(/^(?:[1-9]|[12][0-9]|3[01])$/, "Tanggal cut-off wajib 1–31"),
});

export type HouseholdSettingsFormData = z.infer<typeof householdSettingsSchema>;

export const privacyPreferenceSchema = z.object({
  privacyMasked: z.boolean(),
});

export type PrivacyPreferenceInput = z.infer<typeof privacyPreferenceSchema>;

export const householdDetailsSchema = z
  .strictObject({
    householdName: z.string().trim().min(2).max(120).optional(),
    cutoffDay: z.number().int().min(1).max(31).optional(),
    estimatedMonthlyIncome: z
      .number()
      .int()
      .nonnegative()
      .max(Number.MAX_SAFE_INTEGER)
      .nullable()
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
