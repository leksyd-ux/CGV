import Link from "next/link";
import { CheckoutExperience } from "@/components/dashboard/checkout-experience";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getCartSummary } from "@/features/cart/service";
import { loadDeliveryAvailability } from "@/features/checkout/availability";
import { loadCheckoutPreview } from "@/features/checkout/service";
import { requireCustomerSession } from "@/server/auth/session";
import { listUserAddresses } from "@/server/db/address-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

const BACK_LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium px-small-spacing font-body text-label-large text-text-muted underline decoration-outline underline-offset-4 transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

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
  const loadedAvailability = initialAddressId
    ? await loadDeliveryAvailability({
        userId: user.id,
        addressId: initialAddressId,
      })
    : null;
  const initialAvailability =
    loadedAvailability && loadedAvailability.ok
      ? loadedAvailability.data
      : null;

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-col gap-large-spacing px-base-spacing py-large-spacing"
      >
        <header className="flex flex-col gap-small-spacing">
          <div className="flex flex-wrap items-center justify-between gap-small-spacing">
            <Heading as="h1" size="headline-medium">
              Checkout
            </Heading>
            <Link href="/dashboard" className={BACK_LINK_CLASSES}>
              Back to dashboard
            </Link>
          </div>
          <Text variant="body-medium" tone="muted">
            Review your order and choose how to pay.
          </Text>
        </header>

        <CheckoutExperience
          cart={cart}
          addresses={addresses}
          initialAddressId={initialAddressId}
          initialPreview={initialPreview}
          initialAvailability={initialAvailability}
          phoneVerified={Boolean(user.phone && user.phoneVerifiedAt)}
        />
      </main>
    </div>
  );
}
