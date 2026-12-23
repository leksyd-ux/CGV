import type { ActorType, Prisma } from "@prisma/client";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";

// R27, FR-044, SEC-23: append-only audit trail. Never store secrets or PII:
// no email, phone, address text, OTP code, token, or card data.
export const AUDIT_ACTIONS = [
  "AUTH_SIGNUP",
  "AUTH_SIGNIN",
  "AUTH_SIGNIN_FAILED",
  "AUTH_SIGNOUT",
  "AUTH_EMAIL_VERIFICATION_REQUESTED",
  "AUTH_EMAIL_VERIFIED",
  "AUTH_PHONE_OTP_REQUESTED",
  "AUTH_PHONE_OTP_REQUEST_FAILED",
  "AUTH_PHONE_VERIFIED",
  "AUTH_PHONE_VERIFICATION_FAILED",
  "AUTH_PASSWORD_RESET_REQUESTED",
  "AUTH_PASSWORD_CHANGED",
  "ONBOARDING_PRIVACY_ACK",
  "ONBOARDING_MARKETING_SET",
  "ONBOARDING_NAME_SET",
  "ONBOARDING_COMPLETED",
  "ADDRESS_CREATED",
  "ADDRESS_UPDATED",
  "ADDRESS_DELETED",
  "ADDRESS_DEFAULT_SET",
  "CART_ITEM_ADDED",
  "CART_ITEM_UPDATED",
  "CART_ITEM_REMOVED",
  "CART_CLEARED",
  "CATALOG_DISH_CREATED",
  "CATALOG_DISH_UPDATED",
  "CATALOG_PRODUCT_CREATED",
  "CATALOG_PRODUCT_UPDATED",
  "ORDER_CREATED",
  "ORDER_CONFIRMED",
  "ORDER_COD_ACCEPTED",
  "ORDER_CANCELLED_BY_CUSTOMER",
  "ORDER_HOLD_EXPIRED",
  "PAYMENT_INITIATED",
  "PAYMENT_CHARGE_INITIATED",
  "PAYMENT_CHARGE_FAILED",
  "PAYMENT_WEBHOOK_RECEIVED",
  "PAYMENT_VERIFY_FAILED",
  "PAYMENT_PENDING",
  "PAYMENT_FAILED",
  "PAYMENT_NOT_FOUND",
  "PAYMENT_VERIFIED",
  "PAYMENT_RECONCILED",
  "PAYMENT_REQUIRES_MANUAL_REVIEW",
  "PAYMENT_AMOUNT_MISMATCH",
  "STOCK_DECREMENT_FAILED",
  "DELIVERY_ZONE_CREATED",
  "DELIVERY_ZONE_UPDATED",
  "DELIVERY_AREA_CREATED",
  "DELIVERY_AREA_UPDATED",
  "DELIVERY_CAPACITY_SET",
  "INCIDENT_RECORDED",
  "USER_ROLE_GRANT",
  "ACCOUNT_NAME_UPDATED",
  "ACCOUNT_MARKETING_UPDATED",
  "ACCOUNT_PHONE_UPDATED",
  "ACCOUNT_DELETION_REQUESTED",
  "ACCOUNT_DELETED",
  "CLAIM_SUBMITTED",
  "CLAIM_CLAIMED",
  "CLAIM_DECIDED",
  "CLAIM_PHOTO_ACCESSED",
  "CLAIM_DEADLINE_FLAGGED",
  "COMPLAINT_HANDLER_UPDATED",
  "TAG_REVIEWED",
  "EMAIL_NOTIFICATION_FAILED",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditEntry = {
  actorType: ActorType;
  actorId?: string | null;
  action: AuditAction;
  targetType: string;
  targetId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
};

type AuditWriter = {
  auditLog: {
    create: (args: Prisma.AuditLogCreateArgs) => Promise<unknown>;
  };
};

/**
 * Write an audit row. Pass the transaction client when the action changes
 * database rows so the change and the audit row commit together (DB-10).
 */
export async function writeAudit(
  entry: AuditEntry,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const client = (tx ?? db) as unknown as AuditWriter;
  await client.auditLog.create({
    data: {
      actorType: entry.actorType,
      actorId: entry.actorId ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      beforeJson: entry.before,
      afterJson: entry.after,
    },
  });
}

/**
 * Auth calls Supabase over the network, so they cannot share a database
 * transaction with the audit row. Log the failure instead of failing a
 * successful sign-in.
 */
export async function writeAuditBestEffort(entry: AuditEntry): Promise<void> {
  try {
    await writeAudit(entry);
  } catch (error) {
    logger.error("audit.write_failed", {
      action: entry.action,
      reason: error instanceof Error ? error.message : "unknown",
    });
  }
}
