import Link from "next/link";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { DeleteOrderButton } from "@/components/dashboard/delete-order-button";
import { OrdersEmptySection } from "@/components/dashboard/section-states";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { ChevronRightIcon, ReceiptIcon } from "@/components/ui/icons";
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

export default async function OrdersPage({
  searchParams,
}: {
  searchParams?: Promise<{ removed?: string }>;
}) {
  const user = await requireCustomerSession();
  const params = searchParams ? await searchParams : {};
  const removed = params.removed === "1";
  const orders = await listUserOrders(user.id);

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="orders" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <BackLink href="/dashboard" label="Back to dashboard" />

        {removed ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-large border border-outline-variant bg-success-container px-large-spacing py-base-spacing"
          >
            <Text variant="body-medium" tone="success">
              Unpaid order removed from your orders list.
            </Text>
          </div>
        ) : null}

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
              const statusLabel = STATUS_LABELS[order.status] ?? "Processing";
              const canDelete =
                (order.status === "PENDING_PAYMENT" ||
                  order.status === "EXPIRED") &&
                order.payment?.status !== "SUCCESSFUL";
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
                  className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-shadow hover:shadow-level-2 motion-reduce:transition-none"
                >
                  <div className="flex items-start justify-between gap-base-spacing">
                    <div className="flex min-w-0 items-center gap-small-spacing">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-medium bg-surface-variant text-text-muted"
                      >
                        <ReceiptIcon className="h-5 w-5" />
                      </span>
                      <div className="flex min-w-0 flex-col gap-extra-small-spacing">
                        <Link
                          href={`/orders/${order.id}`}
                          className="truncate font-body text-title-small text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                          {order.orderNumber}
                        </Link>
                        <span className="font-body text-body-small text-text-muted">
                          {kitchens.join(" · ")}
                          {order.createdAt
                            ? ` · ${formatProfileDate(order.createdAt)}`
                            : ""}
                        </span>
                      </div>
                    </div>
                    <Text variant="price-small" className="shrink-0">
                      {formatKoboAsNaira(order.totalKobo)}
                    </Text>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${
                      STATUS_TONES[order.status] ??
                      "bg-primary-container text-on-primary-container"
                    }`}
                  >
                    {statusLabel}
                  </span>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-small-spacing border-t border-outline-variant pt-base-spacing">
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex min-h-[44px] items-center gap-extra-small-spacing rounded-full border border-outline-variant bg-background px-base-spacing py-small-spacing font-body text-label-large text-text transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <span>View order</span>
                      <ChevronRightIcon className="h-4 w-4 shrink-0 text-text-muted" />
                    </Link>
                    {canDelete ? (
                      <DeleteOrderButton
                        orderId={order.id}
                        orderNumber={order.orderNumber}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
