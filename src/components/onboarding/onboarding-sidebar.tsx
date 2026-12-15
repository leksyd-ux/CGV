import { OnboardingProgress } from "@/components/onboarding/onboarding-progress";
import { PhoneVerificationCard } from "@/components/onboarding/phone-verification-card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import type { OnboardingStep } from "@/features/onboarding/service";

type OnboardingSidebarProps = {
  step: OnboardingStep;
  phoneVerified: boolean;
};

export function OnboardingSidebar({
  step,
  phoneVerified,
}: OnboardingSidebarProps) {
  return (
    <aside className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-extra-large-spacing shadow-level-1">
      <div className="flex flex-col gap-extra-small-spacing">
        <Text variant="label-small" tone="muted">
          Welcome to K&P
        </Text>
        <Heading as="h2" size="headline-small">
          Set up your household in a few steps.
        </Heading>
        <Text variant="body-medium" tone="muted">
          Order homemade Kitchen bowls and curated Pantry staples in one
          checkout, delivered in fixed windows.
        </Text>
      </div>

      <OnboardingProgress step={step} />

      <PhoneVerificationCard phoneVerified={phoneVerified} />
    </aside>
  );
}
