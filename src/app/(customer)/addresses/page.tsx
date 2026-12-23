import { AddressBook } from "@/components/dashboard/address-book";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { MAX_ADDRESSES_PER_USER } from "@/features/addresses/constants";
import { requireCustomerSession } from "@/server/auth/session";
import { listUserAddresses } from "@/server/db/address-repository";
import {
  listActiveDeliveryAreas,
  listActiveDeliveryZones,
} from "@/server/db/user-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const user = await requireCustomerSession();
  const [addresses, zones, areas] = await Promise.all([
    listUserAddresses(user.id),
    listActiveDeliveryZones(),
    listActiveDeliveryAreas(),
  ]);

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="addresses" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <BackLink href="/dashboard" label="Back to dashboard" />
        <header className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Addresses
          </Heading>
          <Text variant="body-medium" tone="muted">
            Save up to {MAX_ADDRESSES_PER_USER} delivery addresses for checkout.
          </Text>
        </header>
        <AddressBook
          initialAddresses={addresses}
          zones={zones.map((zone) => ({ id: zone.id, name: zone.name }))}
          areas={areas}
          defaultPhone={user.phone ?? ""}
        />
      </main>
    </div>
  );
}
