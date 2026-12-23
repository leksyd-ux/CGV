import type { Result } from "@/lib/result";
import { insertEmailNotificationOnce } from "@/server/db/notification-repository";

type WelcomeNotificationWriter = {
  insertEmailNotificationOnce(input: {
    userId: string;
    template: string;
    payload: { entityId: string };
    idempotencyKey: string;
  }): Promise<{ id: string }>;
};

export async function queueWelcomeSignupEmail(
  input: { userId: string; supabaseUid: string },
  writer: WelcomeNotificationWriter = { insertEmailNotificationOnce },
): Promise<Result<{ id: string }>> {
  try {
    const notification = await writer.insertEmailNotificationOnce({
      userId: input.userId,
      template: "WELCOME_SIGNUP",
      payload: { entityId: input.supabaseUid },
      idempotencyKey: `WELCOME_SIGNUP:${input.supabaseUid}:EMAIL:v1`,
    });
    return { ok: true, data: { id: notification.id } };
  } catch {
    return { ok: false, error: "Could not queue welcome email." };
  }
}
