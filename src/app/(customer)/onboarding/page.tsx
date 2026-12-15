import { CustomerPageHeader } from "@/components/customer/customer-page-header";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { requireCustomerSession } from "@/server/auth/session";
import {
  listActiveDeliveryAreas,
  listActiveDeliveryZones,
} from "@/server/db/user-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up your household" };

export default async function OnboardingPage() {
  const user = await requireCustomerSession();
  const [zones, areas] = await Promise.all([
    listActiveDeliveryZones(),
    listActiveDeliveryAreas(),
  ]);
  const phoneVerified = Boolean(user.phone && user.phoneVerifiedAt);

  return (
    <main id="main-content" className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-base-spacing py-large-spacing sm:px-extra-large-spacing">
        <CustomerPageHeader />
        <div className="flex flex-1 items-start justify-center py-very-large-spacing">
          <OnboardingWizard
            initialName={user.name}
            initialMarketingOptIn={user.marketingOptIn}
            zones={zones.map((zone) => ({ id: zone.id, name: zone.name }))}
            areas={areas}
            phoneVerified={phoneVerified}
          />
        </div>
      </div>
    </main>
  );
}
