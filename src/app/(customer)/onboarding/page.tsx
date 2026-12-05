// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { requireCustomerSession } from "@/server/auth/session";
import { listActiveDeliveryZones } from "@/server/db/user-repository";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await requireCustomerSession();
  const zones = await listActiveDeliveryZones();

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <OnboardingWizard
        initialName={user.name}
        initialMarketingOptIn={user.marketingOptIn}
        zones={zones.map((zone) => ({ id: zone.id, name: zone.name }))}
      />
    </main>
  );
}
