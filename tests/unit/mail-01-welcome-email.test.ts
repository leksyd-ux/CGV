import { beforeEach, describe, expect, it, vi } from "vitest";
import { queueWelcomeSignupEmail } from "@/features/notifications/service";
import type { PendingEmailNotification } from "@/server/db/notification-repository";
import { sendEmailNotifications } from "@/server/jobs/send-email-notifications";

const { writeAuditBestEffortMock, loggerMock } = vi.hoisted(() => ({
  writeAuditBestEffortMock: vi.fn(),
  loggerMock: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("@/server/audit/write", () => ({
  writeAuditBestEffort: writeAuditBestEffortMock,
}));

vi.mock("@/server/logger", () => ({ logger: loggerMock }));

function notification(
  overrides: Partial<PendingEmailNotification> = {},
): PendingEmailNotification {
  return {
    id: "notification-1",
    template: "WELCOME_SIGNUP",
    payload: { entityId: "supabase-1" },
    idempotencyKey: "WELCOME_SIGNUP:supabase-1:EMAIL:v1",
    failedCount: 0,
    user: { email: "customer@example.com" },
    ...overrides,
  };
}

describe("MAIL-01 welcome email after email verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("FR-001 queues one welcome email with a deterministic idempotency key", async () => {
    const insertMock = vi.fn().mockResolvedValue({ id: "notification-1" });

    await queueWelcomeSignupEmail(
      { userId: "user-1", supabaseUid: "supabase-1" },
      { insertEmailNotificationOnce: insertMock },
    );
    await queueWelcomeSignupEmail(
      { userId: "user-1", supabaseUid: "supabase-1" },
      { insertEmailNotificationOnce: insertMock },
    );

    expect(insertMock).toHaveBeenCalledTimes(2);
    expect(insertMock.mock.calls[0]?.[0]).toMatchObject({
      userId: "user-1",
      template: "WELCOME_SIGNUP",
      idempotencyKey: "WELCOME_SIGNUP:supabase-1:EMAIL:v1",
    });
  });

  it("sends a queued welcome email and marks it sent", async () => {
    const gateway = vi
      .fn()
      .mockResolvedValue({ ok: true, data: { id: "email-1" } });
    const repository = {
      listPendingEmailNotifications: vi
        .fn()
        .mockResolvedValue([notification()]),
      markNotificationSent: vi.fn().mockResolvedValue(undefined),
      markNotificationFailed: vi.fn().mockResolvedValue(undefined),
    };
    const now = new Date();

    const result = await sendEmailNotifications({
      now,
      gateway,
      repository,
    });

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 0 });
    expect(gateway).toHaveBeenCalledWith({
      to: "customer@example.com",
      subject: "Welcome to Kitchen and Pantry",
      html: expect.stringContaining("Welcome to Kitchen and Pantry"),
      idempotencyKey: "WELCOME_SIGNUP:supabase-1:EMAIL:v1",
    });
    expect(repository.markNotificationSent).toHaveBeenCalledWith(
      "notification-1",
      now,
    );
  });

  it("stops after three failed sends", async () => {
    const gateway = vi
      .fn()
      .mockResolvedValue({
        ok: false,
        error: "Email provider rejected the message.",
      });
    const repository = {
      listPendingEmailNotifications: vi
        .fn()
        .mockResolvedValue([notification({ failedCount: 2 })]),
      markNotificationSent: vi.fn().mockResolvedValue(undefined),
      markNotificationFailed: vi.fn().mockResolvedValue(undefined),
    };

    const result = await sendEmailNotifications({ gateway, repository });

    expect(result).toEqual({ sent: 0, failed: 1, skipped: 0 });
    expect(repository.markNotificationFailed).toHaveBeenCalledWith(
      "notification-1",
    );
    expect(writeAuditBestEffortMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: "EMAIL_NOTIFICATION_FAILED" }),
    );
  });
});
