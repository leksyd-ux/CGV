import { DashboardServiceGrid } from "@/components/dashboard/dashboard-service-grid";
import { ButtonLink } from "@/components/ui/button";
import { PinIcon } from "@/components/ui/icons";
import { StorefrontShell } from "@/components/dashboard/storefront-shell";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { EmailVerificationPill } from "@/components/dashboard/email-verification-pill";
import { getCartSummary } from "@/features/cart/service";
import { getKitchenMenu, getPantryCatalog } from "@/features/catalog/service";
import { isEmailVerified } from "@/lib/email-verification";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ payment?: string }>;
} = {}) {
  const user = await requireCustomerSession();
  const params = searchParams ? await searchParams : {};
  const paymentCancelled = params.payment === "cancelled";

  const [dishes, products, cart] = await Promise.all([
    getKitchenMenu(),
    getPantryCatalog(),
    getCartSummary(user.id),
  ]);

  return (
    <StorefrontShell profile={user} initialCart={cart}>
      {!isEmailVerified(user.emailVerifiedAt) ? (
        <EmailVerificationPill email={user.email} />
      ) : null}
      {paymentCancelled ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-base-spacing rounded-large border border-outline-variant bg-surface px-large-spacing py-base-spacing shadow-level-1"
        >
          <div className="flex flex-col gap-extra-small-spacing">
            <Text variant="title-small">Payment was closed</Text>
            <Text variant="body-small" tone="muted">
              No charge was taken. You can try paying again or remove any unpaid
              order in Orders.
            </Text>
          </div>
          <ButtonLink href="/orders" variant="secondary">
            Manage orders
          </ButtonLink>
        </div>
      ) : null}

      <header className="flex max-w-2xl flex-col gap-small-spacing">
        <div className="flex flex-wrap items-center gap-small-spacing">
          <span className="font-body text-label-small uppercase text-secondary">
            Household order
          </span>
          <span className="inline-flex items-center gap-extra-small-spacing rounded-full border border-outline-variant bg-surface px-medium-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
            <PinIcon className="h-3.5 w-3.5" />
            Delivered across Lagos
          </span>
        </div>
        <Heading as="h1" size="headline-large">
          {user.name ? `Welcome back, ${user.name}` : "Welcome back"}
        </Heading>
        <Text variant="body-large" tone="muted">
          Choose a service to start your order. Your Kitchen and Pantry items
          share one cart.
        </Text>
      </header>

      <section aria-label="Choose a service">
        <DashboardServiceGrid
          dishCount={dishes.length}
          productCount={products.length}
          kitchenPreviews={dishes.map((dish, index) => ({
            id: dish.id,
            name: dish.name,
            href: `/kitchen#dish-${dish.id}`,
            imageUrl: dish.imageUrl ?? undefined,
            altText: dish.altText ?? undefined,
            rating: index % 2 === 0 ? 5 : 4,
          }))}
          pantryPreviews={products.map((product, index) => ({
            id: product.id,
            name: product.name,
            href: `/pantry#product-${product.id}`,
            imageUrl: product.imageUrl,
            altText: product.altText,
            rating: index % 2 === 0 ? 5 : 4,
          }))}
        />
      </section>
    </StorefrontShell>
  );
}
