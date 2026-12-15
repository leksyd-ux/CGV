import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { CodAcceptButton } from "@/components/admin/cod-accept-button";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminOrders } from "@/features/admin/operations-service";
import { lagosDayRange } from "@/lib/lagos-delivery";
import { formatKoboAsNaira } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { canManageAdmin } from "@/server/auth/roles";
import { requireOperationsSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const STATUS_VALUES = new Set<OrderStatus>([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "CANCELLED",
  "EXPIRED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
]);

const FILTERS: Array<{ label: string; value?: OrderStatus }> = [
  { label: "All" },
  { label: "Awaiting payment", value: "PENDING_PAYMENT" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Expired", value: "EXPIRED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const PAYMENT_LABELS: Record<string, string> = {
  FLUTTERWAVE_CARD: "Card",
  FLUTTERWAVE_TRANSFER: "Bank transfer",
  FLUTTERWAVE_USSD: "USSD",
  FLUTTERWAVE_BANK_ACCOUNT: "Bank account",
  CASH_ON_DELIVERY: "Cash on delivery",
};

const FILTER_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const FIELD_CLASSES =
  "min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const DATE_TIME = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    date?: string;
    page?: string;
  }>;
}) {
  const user = await requireOperationsSession();
  const params = await searchParams;
  const status =
    params.status && STATUS_VALUES.has(params.status as OrderStatus)
      ? (params.status as OrderStatus)
      : undefined;
  const search = params.q?.trim().slice(0, 100) || undefined;
  const range = params.date ? lagosDayRange(params.date) : null;
  const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);
  const result = await getAdminOrders({
    status,
    search,
    range: range ?? undefined,
    page,
  });
  const { orders, total, pageSize, page: currentPage } = result;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canAccept = canManageAdmin(user.role);

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (search) query.set("q", search);
    if (params.date) query.set("date", params.date);
    if (nextPage > 1) query.set("page", String(nextPage));
    const suffix = query.toString();
    return suffix ? `/admin/orders?${suffix}` : "/admin/orders";
  }

  return (
    <>
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Orders
        </Heading>
        <Text variant="body-medium" tone="muted">
          All customer orders, newest first. COD is confirmed only when an owner
          accepts it.
        </Text>
      </header>

      <nav
        aria-label="Filter orders"
        className="flex flex-wrap items-center gap-small-spacing"
      >
        {FILTERS.map((filter) => {
          const isActive = status === filter.value;
          return (
            <Link
              key={filter.label}
              href={
                filter.value
                  ? `/admin/orders?status=${filter.value}`
                  : "/admin/orders"
              }
              aria-current={isActive ? "page" : undefined}
              className={`${FILTER_CLASSES} ${
                isActive ? "bg-primary text-on-primary" : ""
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      <form
        method="get"
        className="grid gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_auto] sm:items-end"
      >
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="orders-search"
            className="font-body text-label-large text-text"
          >
            Order number or phone
          </label>
          <input
            id="orders-search"
            name="q"
            defaultValue={search}
            className={FIELD_CLASSES}
          />
        </div>
        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="orders-date"
            className="font-body text-label-large text-text"
          >
            Date
          </label>
          <input
            id="orders-date"
            name="date"
            type="date"
            defaultValue={params.date ?? ""}
            className={FIELD_CLASSES}
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <p className="font-body text-body-small text-text-muted">
        {total} {total === 1 ? "order" : "orders"}
        {totalPages > 1 ? ` · page ${currentPage} of ${totalPages}` : ""}
      </p>

      {orders.length === 0 ? (
        <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
          No orders match this filter.
        </p>
      ) : (
        <ul className="flex flex-col gap-small-spacing">
          {orders.map((order) => {
            const codPending =
              order.paymentMethod === "CASH_ON_DELIVERY" &&
              order.status === "PENDING_PAYMENT";
            return (
              <li
                key={order.id}
                className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-extra-small-spacing">
                  <div className="flex flex-wrap items-center gap-small-spacing">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                    >
                      {order.orderNumber}
                    </Link>
                    <span className="rounded-small bg-surface-variant px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
                      {orderStatusLabel(order.status, { codPending })}
                    </span>
                  </div>
                  <span className="font-body text-body-small text-text-muted">
                    {order.customerName ?? "Customer"}
                    {order.customerPhone
                      ? ` · ${order.customerPhone}`
                      : ""} ·{" "}
                    {order.paymentMethod
                      ? (PAYMENT_LABELS[order.paymentMethod] ??
                        order.paymentMethod)
                      : "No payment"}
                  </span>
                  <span className="font-body text-body-small text-text-muted">
                    {[
                      order.hasCooked ? "Kitchen" : null,
                      order.hasPantry ? "Pantry" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    · {DATE_TIME.format(order.createdAt)}
                  </span>
                </div>
                <div className="flex flex-col items-start gap-small-spacing sm:items-end">
                  <Text variant="price-small">
                    {formatKoboAsNaira(order.totalKobo)}
                  </Text>
                  {canAccept && codPending ? (
                    <CodAcceptButton orderId={order.id} />
                  ) : null}
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="inline-flex min-h-[44px] items-center font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    View order
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Order pages"
          className="flex items-center justify-between gap-small-spacing"
        >
          {currentPage > 1 ? (
            <Link
              href={pageHref(currentPage - 1)}
              className="inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text underline-offset-4 hover:underline"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          {currentPage < totalPages ? (
            <Link
              href={pageHref(currentPage + 1)}
              className="inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text underline-offset-4 hover:underline"
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
