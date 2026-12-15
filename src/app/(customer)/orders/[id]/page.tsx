import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderStatus, SubOrderStatus } from "@prisma/client";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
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
  CASH_ON_DELIVERY: "Cash on delivery",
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
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession();
  const { id } = await params;
  const order = await findUserOrderById(user.id, id);
  if (!order) notFound();

  const codPending =
    order.payment?.method === "CASH_ON_DELIVERY" &&
    order.status === "PENDING_PAYMENT";
  const statusLabel = orderStatusLabel(order.status as OrderStatus, {
    codPending,
  });

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <Link
          href="/orders"
          className="inline-flex min-h-[44px] w-fit items-center font-body text-label-large text-text-muted underline decoration-outline underline-offset-4 hover:text-text"
        >
          Back to orders
        </Link>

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
                  <span className="rounded-small bg-surface-variant px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
                    {SUB_ORDER_STATUS[subOrder.status as SubOrderStatus] ??
                      subOrder.status}
                  </span>
                </div>
                <Text variant="body-small" tone="muted">
                  {DATE_ONLY.format(subOrder.scheduledDate)} ·{" "}
                  {subOrder.window.label} ·{" "}
                  {subOrder.window.startTime.toISOString().slice(11, 16)}–
                  {subOrder.window.endTime.toISOString().slice(11, 16)}
                </Text>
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
                  {order.address.landmark
                    ? ` · ${order.address.landmark}`
                    : ""}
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
      </main>
    </div>
  );
}
