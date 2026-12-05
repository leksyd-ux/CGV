// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import {
  AccountSection,
  AddressesEmptySection,
  KitchenEmptySection,
  OrdersEmptySection,
  PantryEmptySection,
  type AccountSnapshot,
} from "@/components/dashboard/section-states";
import { Heading } from "@/components/ui/heading";

type DashboardShellProps = {
  account: AccountSnapshot;
};

export function DashboardShell({ account }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <DashboardNav />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-base-spacing px-base-spacing py-large-spacing">
        <Heading as="h1" size="headline-medium">
          Dashboard
        </Heading>
        <KitchenEmptySection />
        <PantryEmptySection />
        <OrdersEmptySection />
        <AddressesEmptySection />
        <AccountSection account={account} />
      </main>
    </div>
  );
}
