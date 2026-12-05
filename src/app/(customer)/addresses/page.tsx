// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { AddressesEmptySection } from "@/components/dashboard/section-states";
import { Heading } from "@/components/ui/heading";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  await requireCustomerSession();

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="addresses" />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-base-spacing px-base-spacing py-large-spacing">
        <Heading as="h1" size="headline-medium">
          Addresses
        </Heading>
        <AddressesEmptySection />
      </main>
    </div>
  );
}
