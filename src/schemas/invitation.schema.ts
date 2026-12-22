import { z } from "zod";

export const invitationFormSchema = z.strictObject({
  email: z
    .email("Email Google tidak valid")
    .max(254)
    .transform((email) => email.toLowerCase()),
});

export type InvitationFormData = z.infer<typeof invitationFormSchema>;
