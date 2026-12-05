// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { KitchenEmptySection } from "@/components/dashboard/section-states";
import { Heading } from "@/components/ui/heading";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  await requireCustomerSession();

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="kitchen" />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-base-spacing px-base-spacing py-large-spacing">
        <Heading as="h1" size="headline-medium">
          Kitchen
        </Heading>
        <KitchenEmptySection />
      </main>
    </div>
  );
}
