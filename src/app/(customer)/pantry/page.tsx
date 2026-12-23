import { PantryStorefront } from "@/components/dashboard/pantry-storefront";
import { StorefrontPageHeader } from "@/components/dashboard/storefront-page-header";
import { StorefrontShell } from "@/components/dashboard/storefront-shell";
import { getCartSummary } from "@/features/cart/service";
import { getPantryCatalog } from "@/features/catalog/service";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pantry" };

export default async function PantryPage() {
  const user = await requireCustomerSession();
  const [products, cart] = await Promise.all([
    getPantryCatalog(),
    getCartSummary(user.id),
  ]);

  return (
    <StorefrontShell
      profile={user}
      activeSection="pantry"
      initialCart={cart}
      showCart={false}
    >
      <StorefrontPageHeader
        eyebrow="Pantry"
        title="Dry pantry staples, clearly labelled."
        description="Foreign and trusted local packaged goods, verified before publishing. Add what you need to the same cart as your Kitchen order."
        backHref="/dashboard"
        backLabel="Back to dashboard"
        facts={[
          `${products.length} ${products.length === 1 ? "product" : "products"} available`,
          "DRY packaged goods",
          "One shared cart",
          "Delivered across Lagos",
        ]}
      />

      <PantryStorefront products={products} />
    </StorefrontShell>
  );
}
