import { z } from "zod";

export const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export const deleteAccountServiceSchema = deleteAccountSchema.extend({
  userId: z.string().uuid(),
  supabaseUid: z.string().uuid(),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountServiceSchema>;
