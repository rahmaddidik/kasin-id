import { z } from "zod";

export const googleProfileSchema = z.object({
  sub: z.string().regex(/^[\x21-\x7E]{1,255}$/),
  email: z
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  email_verified: z.literal(true),
  name: z.string().optional(),
});

export const householdSelectionSchema = z.object({
  householdSelection: z.union([z.uuid(), z.literal("own")]),
});
