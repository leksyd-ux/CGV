import { notFound } from "next/navigation";
import type { OrderStatus, SubOrderStatus } from "@prisma/client";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { DeleteOrderButton } from "@/components/dashboard/delete-order-button";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { customerStatusLabel } from "@/features/complaints/status";
import { formatKoboAsNaira } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { requireCustomerSession } from "@/server/auth/session";
import { findUserOrderById } from "@/server/db/order-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order details" };

const DATE_ONLY = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const DATE_TIME = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});
const PAYMENT_LABELS: Record<string, string> = {
  FLUTTERWAVE_CARD: "Card",
  FLUTTERWAVE_TRANSFER: "Bank transfer",
  FLUTTERWAVE_USSD: "USSD",
  FLUTTERWAVE_BANK_ACCOUNT: "Bank account",
};
const SUB_ORDER_STATUS: Record<SubOrderStatus, string> = {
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

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ payment?: string }>;
}) {
  const user = await requireCustomerSession();
  const [{ id }, query] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve<{ payment?: string }>({}),
  ]);
  const order = await findUserOrderById(user.id, id);
  if (!order) notFound();

  const paymentSubmitted = query.payment === "submitted";
  const canDelete =
    (order.status === "PENDING_PAYMENT" || order.status === "EXPIRED") &&
    order.payment?.status !== "SUCCESSFUL";
  const statusLabel = orderStatusLabel(order.status as OrderStatus);

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <div className="flex flex-wrap items-center justify-between gap-small-spacing">
          <BackLink href="/orders" label="Back to orders" />
          {canDelete ? (
            <DeleteOrderButton
              orderId={order.id}
              orderNumber={order.orderNumber}
              redirectOnDelete
            />
          ) : null}
        </div>

        {paymentSubmitted && order.status === "PENDING_PAYMENT" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-large border border-outline-variant bg-surface px-large-spacing py-base-spacing shadow-level-1"
          >
            <Text variant="body-medium">
              Payment submitted. We are confirming your transaction with
              Flutterwave now.
            </Text>
          </div>
        ) : null}

        <header className="flex flex-col gap-small-spacing">
          <div className="flex flex-wrap items-center gap-small-spacing">
            <Heading as="h1" size="headline-medium">
              {order.orderNumber}
            </Heading>
            <span
              className={`inline-flex items-center rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${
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
            Placed {DATE_TIME.format(order.createdAt)}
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
                  <span className="rounded-full bg-surface-variant px-medium-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
                    {SUB_ORDER_STATUS[subOrder.status as SubOrderStatus] ??
                      subOrder.status}
                  </span>
                </div>
                {subOrder.scheduledDate && subOrder.window ? (
                  <Text variant="body-small" tone="muted">
                    {DATE_ONLY.format(subOrder.scheduledDate)} ·{" "}
                    {subOrder.window.label} ·{" "}
                    {subOrder.window.startTime.toISOString().slice(11, 16)}–
                    {subOrder.window.endTime.toISOString().slice(11, 16)}
                  </Text>
                ) : (
                  <Text variant="body-small" tone="muted">
                    Standard delivery
                  </Text>
                )}
                <ul className="flex flex-col divide-y divide-outline-variant">
                  {subOrder.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-base-spacing py-small-spacing first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-col gap-extra-small-spacing">
                        <span className="font-body text-title-small text-text">
                          {item.dish?.name ?? item.product?.name ?? "Item"}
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
          </div>

          <aside className="flex flex-col gap-large-spacing">
            <section className={SECTION_CLASSES}>
              <Heading as="h2" size="title-large">
                Delivery
              </Heading>
              <div className="flex flex-col gap-extra-small-spacing">
                <span className="font-body text-title-small text-text">
                  {order.address.label}
                </span>
                <span className="font-body text-body-medium text-text">
                  {order.address.street}
                </span>
                <span className="font-body text-body-small text-text-muted">
                  {order.address.deliveryArea?.name ?? order.address.area} ·{" "}
                  {order.address.zone.name}
                  {order.address.landmark ? ` · ${order.address.landmark}` : ""}
                </span>
              </div>
            </section>

            <section className={SECTION_CLASSES}>
              <Heading as="h2" size="title-large">
                Payment
              </Heading>
              <dl className="flex flex-col gap-small-spacing">
                <div className="flex justify-between gap-base-spacing">
                  <dt className="font-body text-body-small text-text-muted">
                    Subtotal
                  </dt>
                  <dd className="font-body text-price-small text-text">
                    {formatKoboAsNaira(order.subtotalKobo)}
                  </dd>
                </div>
                <div className="flex justify-between gap-base-spacing">
                  <dt className="font-body text-body-small text-text-muted">
                    Delivery
                  </dt>
                  <dd className="font-body text-price-small text-text">
                    {formatKoboAsNaira(order.deliveryFeeKobo)}
                  </dd>
                </div>
                <div className="flex justify-between gap-base-spacing border-t border-outline-variant pt-small-spacing">
                  <dt className="font-body text-title-medium text-text">
                    Total
                  </dt>
                  <dd className="font-body text-price-large text-text">
                    {formatKoboAsNaira(order.totalKobo)}
                  </dd>
                </div>
                {order.payment ? (
                  <div className="flex justify-between gap-base-spacing">
                    <dt className="font-body text-body-small text-text-muted">
                      Method
                    </dt>
                    <dd className="font-body text-body-small text-text">
                      {PAYMENT_LABELS[order.payment.method] ??
                        order.payment.method}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>
          </aside>
        </div>

        {order.status !== "PENDING_PAYMENT" && order.status !== "EXPIRED" ? (
          <div className="flex flex-wrap items-center justify-start gap-small-spacing pt-small-spacing">
            <a
              href={`/orders/${order.id}/complaint`}
              className="inline-flex min-h-[44px] items-center rounded-full border border-warning/40 bg-warning-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-secondary-container underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              Having problems with this order?
            </a>
            {order.subOrders
              .flatMap((subOrder) => subOrder.claims)
              .map((claim) => {
                const label = customerStatusLabel(
                  claim.status,
                  claim.decisions[0]?.decision ?? null,
                );
                const pillTone =
                  label === "Approved"
                    ? "border-success/40 bg-success-container text-success"
                    : label === "Rejected"
                      ? "border-error/40 bg-error-container text-on-error-container"
                      : "border-outline-variant bg-surface-variant text-text";
                return (
                  <a
                    key={claim.referenceCode}
                    href={`/complaints/${claim.referenceCode}`}
                    className={`inline-flex min-h-[44px] items-center rounded-full border px-medium-spacing py-extra-small-spacing font-body text-label-small underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${pillTone}`}
                  >
                    Complaint {claim.referenceCode}: {label}
                  </a>
                );
              })}
          </div>
        ) : null}
      </main>
    </div>
  );
}
