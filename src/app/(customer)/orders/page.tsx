import Link from "next/link";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { OrdersEmptySection } from "@/components/dashboard/section-states";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { formatProfileDate } from "@/lib/format-date";
import { formatKoboAsNaira } from "@/lib/money";
import { requireCustomerSession } from "@/server/auth/session";
import { listUserOrders } from "@/server/db/order-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  PARTIALLY_REFUNDED: "Partially refunded",
  REFUNDED: "Refunded",
};

const STATUS_TONES: Record<string, string> = {
  CONFIRMED: "bg-success-container text-success",
  CANCELLED: "bg-error-container text-on-error-container",
  EXPIRED: "bg-surface-variant text-text-muted",
  PARTIALLY_REFUNDED: "bg-primary-container text-on-primary-container",
  REFUNDED: "bg-primary-container text-on-primary-container",
};

export default async function OrdersPage() {
  const user = await requireCustomerSession();
  const orders = await listUserOrders(user.id);

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="orders" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-col gap-large-spacing px-base-spacing py-large-spacing"
      >
        <header className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Orders
          </Heading>
          <Text variant="body-medium" tone="muted">
            Your recent orders and their payment status.
          </Text>
        </header>

        {orders.length === 0 ? (
          <OrdersEmptySection />
        ) : (
          <ul className="grid gap-base-spacing md:grid-cols-2">
            {orders.map((order) => {
              const isCod = order.payment?.method === "CASH_ON_DELIVERY";
              const statusLabel =
                order.status === "PENDING_PAYMENT" && isCod
                  ? "Awaiting confirmation"
                  : (STATUS_LABELS[order.status] ?? "Processing");
              const kitchens = Array.from(
                new Set(
                  order.subOrders.map((subOrder) =>
                    subOrder.type === "COOKED" ? "Kitchen" : "Pantry",
                  ),
                ),
              );
              return (
                <li
                  key={order.id}
                  className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing"
                >
                  <div className="flex items-start justify-between gap-base-spacing">
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      {order.orderNumber}
                    </Link>
                    <Text variant="price-small">
                      {formatKoboAsNaira(order.totalKobo)}
                    </Text>
                  </div>
                  <span
                    className={`inline-flex w-fit rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${
                      STATUS_TONES[order.status] ??
                      "bg-primary-container text-on-primary-container"
                    }`}
                  >
                    {statusLabel}
                  </span>
                  <span className="font-body text-body-small text-text-muted">
                    {kitchens.join(" · ")}
                    {order.createdAt
                      ? ` · ${formatProfileDate(order.createdAt)}`
                      : ""}
                  </span>
                  <Link
                    href={`/orders/${order.id}`}
                    className="mt-auto inline-flex min-h-[44px] w-fit items-center font-body text-label-large text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    View order
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
