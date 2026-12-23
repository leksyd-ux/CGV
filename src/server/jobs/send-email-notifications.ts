import type { Prisma } from "@prisma/client";
import { writeAuditBestEffort } from "@/server/audit/write";
import {
  listPendingEmailNotifications,
  markNotificationFailed,
  markNotificationSent,
  type PendingEmailNotification,
} from "@/server/db/notification-repository";
import { sendResendEmail, type EmailGateway } from "@/server/email/resend";
import { logger } from "@/server/logger";

export type SendEmailNotificationsResult = {
  sent: number;
  failed: number;
  skipped: number;
};

export type EmailNotificationRepository = {
  listPendingEmailNotifications: (
    limit: number,
  ) => Promise<PendingEmailNotification[]>;
  markNotificationSent: (id: string, sentAt: Date) => Promise<void>;
  markNotificationFailed: (id: string) => Promise<void>;
};

type EmailTemplate = { subject: string; html: string };

const WELCOME_HTML =
  '<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.5;color:#2b2b2b;"><h1>Welcome to Kitchen and Pantry</h1><p>Thanks for signing up. Your email is verified and your account is ready.</p><p>You can now complete your profile and start shopping.</p></div>';

const TEMPLATES: Record<string, EmailTemplate> = {
  WELCOME_SIGNUP: {
    subject: "Welcome to Kitchen and Pantry",
    html: WELCOME_HTML,
  },
};

function readEntityId(payload: Prisma.JsonValue): string | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return null;
  }
  const value: unknown = (payload as Record<string, unknown>).entityId;
  return typeof value === "string" ? value : null;
}

async function handleFailure(
  notification: PendingEmailNotification,
  repository: EmailNotificationRepository,
  reason: string,
): Promise<void> {
  const attempts = notification.failedCount + 1;
  await repository.markNotificationFailed(notification.id);
  logger.warn("email.notification.send_failed", {
    notificationId: notification.id,
    attempts,
    reason,
  });
  if (attempts >= 3) {
    await writeAuditBestEffort({
      actorType: "SYSTEM",
      action: "EMAIL_NOTIFICATION_FAILED",
      targetType: "Notification",
      targetId: notification.id,
      after: { attempts, template: notification.template },
    });
  }
}

export async function sendEmailNotifications(
  input: {
    now?: Date;
    limit?: number;
    gateway?: EmailGateway;
    repository?: EmailNotificationRepository;
  } = {},
): Promise<SendEmailNotificationsResult> {
  const gateway = input.gateway ?? sendResendEmail;
  const repository: EmailNotificationRepository = input.repository ?? {
    listPendingEmailNotifications,
    markNotificationSent,
    markNotificationFailed,
  };
  const now = input.now ?? new Date();
  const result: SendEmailNotificationsResult = {
    sent: 0,
    failed: 0,
    skipped: 0,
  };
  const limit = Math.min(Math.max(input.limit ?? 25, 1), 100);
  const notifications = await repository.listPendingEmailNotifications(limit);

  for (const notification of notifications) {
    const template = TEMPLATES[notification.template];
    const to = notification.user.email;
    if (!template || !to || !readEntityId(notification.payload)) {
      result.skipped += 1;
      continue;
    }

    const sent = await gateway({
      to,
      subject: template.subject,
      html: template.html,
      idempotencyKey: notification.idempotencyKey,
    });

    if (sent.ok) {
      await repository.markNotificationSent(notification.id, now);
      result.sent += 1;
      continue;
    }

    await handleFailure(notification, repository, sent.error);
    result.failed += 1;
  }

  return result;
}
