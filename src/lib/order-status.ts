import type { OrderStatus } from "@prisma/client";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  PARTIALLY_REFUNDED: "Partially refunded",
  REFUNDED: "Refunded",
};

export function orderStatusLabel(
  status: OrderStatus,
  options: { codPending?: boolean } = {},
): string {
  if (options.codPending && status === "PENDING_PAYMENT") {
    return "Awaiting confirmation";
  }
  return ORDER_STATUS_LABELS[status];
}
