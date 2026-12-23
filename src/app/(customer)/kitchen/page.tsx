import { KitchenStorefront } from "@/components/dashboard/kitchen-storefront";
import { StorefrontPageHeader } from "@/components/dashboard/storefront-page-header";
import { StorefrontShell } from "@/components/dashboard/storefront-shell";
import { getCartSummary } from "@/features/cart/service";
import { getKitchenMenu } from "@/features/catalog/service";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kitchen" };

export default async function KitchenPage() {
  const user = await requireCustomerSession();
  const [dishes, cart] = await Promise.all([
    getKitchenMenu(),
    getCartSummary(user.id),
  ]);

  return (
    <StorefrontShell
      profile={user}
      activeSection="kitchen"
      initialCart={cart}
      showCart={false}
    >
      <StorefrontPageHeader
        eyebrow="Kitchen"
        title="Homemade bowls, portioned by the kitchen."
        description="Choose the bowl size the kitchen has posted, check approved dietary and allergen tags, and add it to your shared cart."
        backHref="/dashboard"
        backLabel="Back to dashboard"
        facts={[
          `${dishes.length} ${dishes.length === 1 ? "meal" : "meals"} available`,
          "Delivered across Lagos",
          "One shared cart",
        ]}
      />

      <KitchenStorefront dishes={dishes} />
    </StorefrontShell>
  );
}
