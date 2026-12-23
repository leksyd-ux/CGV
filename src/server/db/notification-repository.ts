import type { Prisma } from "@prisma/client";
import { db } from "@/server/db/client";

export type PendingEmailNotification = {
  id: string;
  template: string;
  payload: Prisma.JsonValue;
  idempotencyKey: string;
  failedCount: number;
  user: { email: string | null };
};

export type QueueEmailInput = {
  userId: string;
  template: string;
  payload: Prisma.InputJsonValue;
  idempotencyKey: string;
};

export async function insertEmailNotificationOnce(
  input: QueueEmailInput,
): Promise<{ id: string }> {
  return db.notification.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    update: {},
    create: {
      userId: input.userId,
      channel: "EMAIL",
      template: input.template,
      payload: input.payload,
      idempotencyKey: input.idempotencyKey,
    },
    select: { id: true },
  });
}

export async function listPendingEmailNotifications(
  limit: number,
): Promise<PendingEmailNotification[]> {
  return db.notification.findMany({
    where: {
      channel: "EMAIL",
      sentAt: null,
      failedCount: { lt: 3 },
    },
    select: {
      id: true,
      template: true,
      payload: true,
      idempotencyKey: true,
      failedCount: true,
      user: { select: { email: true } },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
}

export async function markNotificationSent(
  id: string,
  sentAt: Date,
): Promise<void> {
  await db.notification.update({
    where: { id },
    data: { sentAt },
  });
}

export async function markNotificationFailed(id: string): Promise<void> {
  await db.notification.update({
    where: { id },
    data: { failedCount: { increment: 1 } },
  });
}
