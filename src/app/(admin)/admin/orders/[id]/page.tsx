import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderStatus, SubOrderStatus } from "@prisma/client";
import { CodAcceptButton } from "@/components/admin/cod-accept-button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminOrder } from "@/features/admin/operations-service";
import { formatKoboAsNaira } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { canManageAdmin } from "@/server/auth/roles";
import { requireOperationsSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order detail" };

const DATE_TIME = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});
const DATE_ONLY = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const PAYMENT_LABELS: Record<string, string> = {
  FLUTTERWAVE_CARD: "Card",
  FLUTTERWAVE_TRANSFER: "Bank transfer",
  FLUTTERWAVE_USSD: "USSD",
  FLUTTERWAVE_BANK_ACCOUNT: "Bank account",
  CASH_ON_DELIVERY: "Cash on delivery",
};

const SUB_ORDER_STATUS_LABELS: Record<SubOrderStatus, string> = {
  PENDING: "Pending",
  PREPARING: "Preparing",
  READY: "Ready",
  ASSIGNED: "Assigned",
  PICKED_UP: "Picked up",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

const SECTION_CLASSES =
  "flex flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireOperationsSession();
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  const codPending =
    order.payment?.method === "CASH_ON_DELIVERY" &&
    order.status === "PENDING_PAYMENT";
  const canAccept = canManageAdmin(user.role);
  const statusLabel = orderStatusLabel(order.status as OrderStatus, {
    codPending,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-small-spacing">
        <Link
          href="/admin/orders"
          className="inline-flex min-h-[44px] items-center font-body text-label-large text-text-muted underline decoration-outline underline-offset-4 hover:text-text"
        >
          Back to orders
        </Link>
        <Text variant="body-small" tone="muted">
          Created {DATE_TIME.format(order.createdAt)}
        </Text>
      </div>

      <header className="flex flex-col gap-small-spacing">
        <div className="flex flex-wrap items-center gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            {order.orderNumber}
          </Heading>
          <span
            className={`inline-flex rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${
              order.status === "CONFIRMED"
                ? "bg-success-container text-success"
                : order.status === "CANCELLED"
                  ? "bg-error-container text-on-error-container"
                  : "bg-primary-container text-on-primary-container"
            }`}
          >
            {statusLabel}
          </span>
        </div>
        <Text variant="body-medium" tone="muted">
          {order.customerName ?? "Customer"} ·{" "}
          {order.customerPhone ?? "No phone"}
        </Text>
      </header>

      <div className="grid gap-large-spacing lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start">
        <div className="flex flex-col gap-large-spacing">
          {order.subOrders.map((subOrder) => (
            <section key={subOrder.id} className={SECTION_CLASSES}>
              <div className="flex flex-wrap items-center justify-between gap-small-spacing">
                <Heading as="h2" size="title-large">
                  {subOrder.type === "COOKED" ? "Kitchen" : "Pantry"}
                </Heading>
                <span className="rounded-small bg-surface-variant px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
                  {SUB_ORDER_STATUS_LABELS[subOrder.status as SubOrderStatus] ??
                    subOrder.status}
                </span>
              </div>
              <Text variant="body-small" tone="muted">
                {DATE_ONLY.format(subOrder.scheduledDate)} ·{" "}
                {subOrder.windowLabel} · {subOrder.windowStart}–
                {subOrder.windowEnd}
              </Text>
              <ul className="flex flex-col divide-y divide-outline-variant">
                {subOrder.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-base-spacing py-small-spacing first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-col gap-extra-small-spacing">
                      <span className="font-body text-title-small text-text">
                        {item.name}
                      </span>
                      <span className="font-body text-body-small text-text-muted">
                        {item.quantity} ×{" "}
                        {formatKoboAsNaira(item.unitPriceKobo)}
                      </span>
                    </div>
                    <span className="font-body text-price-small text-text">
                      {formatKoboAsNaira(item.lineTotalKobo)}
                    </span>
                  </li>
                ))}
              </ul>
              {subOrder.notes ? (
                <Text variant="body-small" tone="muted">
                  Note: {subOrder.notes}
                </Text>
              ) : null}
              <div className="flex items-center justify-between border-t border-outline-variant pt-small-spacing">
                <Text variant="body-small" tone="muted">
                  Subtotal
                </Text>
                <Text variant="price-small">
                  {formatKoboAsNaira(subOrder.subtotalKobo)}
                </Text>
              </div>
            </section>
          ))}

          <section className={SECTION_CLASSES}>
            <Heading as="h2" size="title-large">
              Totals
            </Heading>
            <dl className="flex flex-col gap-small-spacing">
              <div className="flex justify-between gap-base-spacing">
                <dt className="font-body text-body-medium text-text-muted">
                  Subtotal
                </dt>
                <dd className="font-body text-price-small text-text">
                  {formatKoboAsNaira(order.subtotalKobo)}
                </dd>
              </div>
              <div className="flex justify-between gap-base-spacing">
                <dt className="font-body text-body-medium text-text-muted">
                  Delivery
                </dt>
                <dd className="font-body text-price-small text-text">
                  {formatKoboAsNaira(order.deliveryFeeKobo)}
                </dd>
              </div>
              <div className="flex justify-between gap-base-spacing border-t border-outline-variant pt-small-spacing">
                <dt className="font-body text-title-medium text-text">Total</dt>
                <dd className="font-body text-price-large text-text">
                  {formatKoboAsNaira(order.totalKobo)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="flex flex-col gap-large-spacing">
          <section className={SECTION_CLASSES}>
            <Heading as="h2" size="title-large">
              Customer
            </Heading>
            <dl className="flex flex-col gap-small-spacing">
              <div className="flex flex-col gap-extra-small-spacing">
                <dt className="font-body text-label-medium text-text-muted">
                  Name
                </dt>
                <dd className="font-body text-body-medium text-text">
                  {order.customerName ?? "Not set"}
                </dd>
              </div>
              <div className="flex flex-col gap-extra-small-spacing">
                <dt className="font-body text-label-medium text-text-muted">
                  Email
                </dt>
                <dd className="break-words font-body text-body-medium text-text">
                  {order.customerEmail ?? "Not set"}
                </dd>
              </div>
              <div className="flex flex-col gap-extra-small-spacing">
                <dt className="font-body text-label-medium text-text-muted">
                  Phone
                </dt>
                <dd className="font-body text-body-medium text-text">
                  {order.customerPhone ?? "Not set"}
                </dd>
              </div>
            </dl>
          </section>

          <section className={SECTION_CLASSES}>
            <Heading as="h2" size="title-large">
              Delivery
            </Heading>
            <div className="flex flex-col gap-extra-small-spacing">
              <span className="font-body text-label-medium text-text-muted">
                Address
              </span>
              <span className="font-body text-title-small text-text">
                {order.address.label}
              </span>
              <span className="font-body text-body-medium text-text">
                {order.address.street}
              </span>
              <span className="font-body text-body-small text-text-muted">
                {order.address.areaName ?? order.address.area} ·{" "}
                {order.address.zoneName}
                {order.address.landmark
                  ? ` · ${order.address.landmark}`
                  : ""}
              </span>
              <span className="font-body text-body-small text-text-muted">
                Contact: {order.address.phone}
              </span>
            </div>
          </section>

          <section className={SECTION_CLASSES}>
            <Heading as="h2" size="title-large">
              Payment
            </Heading>
            {order.payment ? (
              <dl className="flex flex-col gap-small-spacing">
                <div className="flex justify-between gap-base-spacing">
                  <dt className="font-body text-body-small text-text-muted">
                    Method
                  </dt>
                  <dd className="font-body text-body-small text-text">
                    {PAYMENT_LABELS[order.payment.method] ??
                      order.payment.method}
                  </dd>
                </div>
                <div className="flex justify-between gap-base-spacing">
                  <dt className="font-body text-body-small text-text-muted">
                    Status
                  </dt>
                  <dd className="font-body text-body-small text-text">
                    {order.payment.status}
                  </dd>
                </div>
                <div className="flex justify-between gap-base-spacing">
                  <dt className="font-body text-body-small text-text-muted">
                    Amount
                  </dt>
                  <dd className="font-body text-body-small text-text">
                    {formatKoboAsNaira(order.payment.amountKobo)}
                  </dd>
                </div>
                {order.payment.reference ? (
                  <div className="flex flex-col gap-extra-small-spacing">
                    <dt className="font-body text-body-small text-text-muted">
                      Reference
                    </dt>
                    <dd className="break-all font-body text-body-small text-text">
                      {order.payment.reference}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <Text variant="body-small" tone="muted">
                No payment record.
              </Text>
            )}

            {canAccept && codPending ? (
              <div className="border-t border-outline-variant pt-base-spacing">
                <Text variant="body-small" tone="muted">
                  Confirm cash on delivery so the order can proceed.
                </Text>
                <div className="mt-small-spacing">
                  <CodAcceptButton orderId={order.id} />
                </div>
              </div>
            ) : null}
          </section>

          {order.requiresFraudReview ? (
            <section className={SECTION_CLASSES}>
              <Text variant="body-small" tone="muted">
                Fraud review is required for this order.
              </Text>
            </section>
          ) : null}
        </aside>
      </div>
    </>
  );
}
