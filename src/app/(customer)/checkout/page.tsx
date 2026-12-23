import { CheckoutExperience } from "@/components/dashboard/checkout-experience";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getCartSummary } from "@/features/cart/service";
import { loadCheckoutPreview } from "@/features/checkout/service";
import { requireCustomerSession } from "@/server/auth/session";
import { listUserAddresses } from "@/server/db/address-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireCustomerSession();
  const [cart, addresses] = await Promise.all([
    getCartSummary(user.id),
    listUserAddresses(user.id),
  ]);

  const initialAddressId =
    cart.items.length > 0
      ? (addresses.find((address) => address.isDefault)?.id ??
        addresses[0]?.id ??
        null)
      : null;
  const loadedPreview = initialAddressId
    ? await loadCheckoutPreview({
        userId: user.id,
        addressId: initialAddressId,
      })
    : null;
  const initialPreview =
    loadedPreview && loadedPreview.ok ? loadedPreview.data : null;

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <BackLink href="/dashboard" label="Back to dashboard" />
        <header className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Checkout
          </Heading>
          <Text variant="body-medium" tone="muted">
            Review your order and choose how to pay.
          </Text>
        </header>

        <CheckoutExperience
          cart={cart}
          addresses={addresses}
          initialAddressId={initialAddressId}
          initialPreview={initialPreview}
        />
      </main>
    </div>
  );
}
