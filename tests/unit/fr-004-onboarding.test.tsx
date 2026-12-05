import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn(),
}));

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import {
  DEFAULT_MARKETING_OPT_IN,
  EMPTY_ZONES_MESSAGE,
  advanceOnboardingStep,
  canOpenOnboardingStep,
  createInitialOnboardingState,
  saveMarketingChoice,
} from "@/features/onboarding/service";

describe("FR-004 and R39 onboarding rules", () => {
  it("FR-004 requires privacy acknowledgement before step 2 opens", () => {
    const initial = createInitialOnboardingState();
    expect(initial.privacyAcknowledged).toBe(false);
    expect(canOpenOnboardingStep(2, initial)).toBe(false);

    const blocked = advanceOnboardingStep(initial, 2);
    expect(blocked.ok).toBe(false);

    const acknowledged = { ...initial, privacyAcknowledged: true };
    expect(canOpenOnboardingStep(2, acknowledged)).toBe(true);
    expect(advanceOnboardingStep(acknowledged, 2).ok).toBe(true);
  });

  it("R39 sets marketing opt-in off by default and blocks saving before privacy acknowledgement", async () => {
    const initial = createInitialOnboardingState();
    expect(initial.marketingOptIn).toBe(false);
    expect(DEFAULT_MARKETING_OPT_IN).toBe(false);

    const blocked = await saveMarketingChoice({
      userId: "00000000-0000-0000-0000-000000000001",
      privacyAcknowledged: false,
      marketingOptIn: true,
    });
    expect(blocked.ok).toBe(false);
  });

  it("FR-004 renders privacy step first in OnboardingWizard", () => {
    const html = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
      />,
    );
    expect(html).toContain("Privacy notice");
    expect(html).toContain("I have read and acknowledge this privacy notice.");
    expect(html).not.toContain("Marketing updates");
  });

  it("FR-001 renders email and password sign-in form with no SSO providers", () => {
    const html = renderToStaticMarkup(<EmailAuthForm />);
    expect(html).toContain("Email");
    expect(html).toContain("Password");
    expect(html).toContain("Sign in");
    expect(html).toContain("Create account");
    expect(html).not.toContain("Google");
  });

  it("Q13 defines clear empty-state text when no delivery zones exist", () => {
    expect(EMPTY_ZONES_MESSAGE).toBe("Delivery areas are not set up yet.");
  });
});
