import { DashboardServiceGrid } from "@/components/dashboard/dashboard-service-grid";
import { CalendarIcon } from "@/components/ui/icons";
import { StorefrontShell } from "@/components/dashboard/storefront-shell";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getCartSummary } from "@/features/cart/service";
import { getKitchenMenu, getPantryCatalog } from "@/features/catalog/service";
import { formatDeliveryDate, getNextDeliveryDate } from "@/lib/lagos-delivery";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireCustomerSession();
  const [dishes, products, cart] = await Promise.all([
    getKitchenMenu(),
    getPantryCatalog(),
    getCartSummary(user.id),
  ]);

  const kitchenDish =
    dishes.find((dish) => dish.portions.length > 0) ?? dishes[0] ?? null;
  const kitchenPortion = kitchenDish?.portions[0] ?? null;
  const featuredProduct = products[0] ?? null;
  const nextDeliveryLabel = formatDeliveryDate(getNextDeliveryDate().date);

  return (
    <StorefrontShell profile={user} initialCart={cart}>
      <header className="flex max-w-2xl flex-col gap-small-spacing">
        <div className="flex flex-wrap items-center gap-small-spacing">
          <span className="font-body text-label-small uppercase text-secondary">
            Household order
          </span>
          <span className="inline-flex items-center gap-extra-small-spacing rounded-small bg-surface px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
            <CalendarIcon className="h-3.5 w-3.5" />
            Next delivery · {nextDeliveryLabel}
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
          kitchenPreview={
            kitchenDish
              ? {
                  name: kitchenDish.name,
                  detail: kitchenPortion?.label ?? "Portions coming soon",
                  priceKobo: kitchenPortion?.priceKobo,
                }
              : null
          }
          pantryPreview={
            featuredProduct
              ? {
                  name: featuredProduct.name,
                  detail: `${featuredProduct.brand} · ${featuredProduct.sizeLabel}`,
                  priceKobo: featuredProduct.priceKobo,
                  imageUrl: featuredProduct.imageUrl,
                  altText: featuredProduct.altText,
                }
              : null
          }
        />
      </section>
    </StorefrontShell>
  );
}
