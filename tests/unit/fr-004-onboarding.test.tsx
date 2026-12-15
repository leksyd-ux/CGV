import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn(),
}));

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { PasswordRequirements } from "@/components/auth/password-requirements";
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
        phoneVerified={false}
      />,
    );
    expect(html).toContain("Privacy notice");
    expect(html).toContain("I have read and acknowledge this privacy notice.");
    expect(html).not.toContain("Marketing updates");
  });

  it("FR-004 highlights phone verification and keeps setup skippable", () => {
    const unverified = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
        phoneVerified={false}
      />,
    );
    expect(unverified).toContain("Verify your phone");
    expect(unverified).toContain("Verify phone number");
    expect(unverified).toContain("Skip for now");
    expect(unverified).not.toContain("Phone verified");

    const verified = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
        phoneVerified={true}
      />,
    );
    expect(verified).toContain("Phone verified");
    expect(verified).not.toContain("Verify phone number");
  });

  it("FR-004 keeps the sidebar focused on setup status", () => {
    const html = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
        phoneVerified={false}
      />,
    );
    expect(html).toContain("Set up your household in a few steps.");
    expect(html).not.toContain("Why households choose K&P");
    expect(html).not.toContain("Good to know");
  });

  it("FR-001 renders email and password sign-in form with no SSO providers", () => {
    const html = renderToStaticMarkup(<EmailAuthForm mode="sign-in" />);
    expect(html).toContain("Email address");
    expect(html).toContain("Password");
    expect(html).toContain("Sign in");
    expect(html).toContain("Forgot password?");
    expect(html).toContain("Create one");
    expect(html).not.toContain("Google");
    expect(html).not.toContain("Facebook");
    expect(html).not.toContain("Apple");
  });

  it("FR-001 locks the auth CTA until the fields are valid", () => {
    const signUp = renderToStaticMarkup(<EmailAuthForm mode="sign-up" />);
    expect(signUp).toMatch(/type="submit"[^>]*disabled/);

    const signIn = renderToStaticMarkup(<EmailAuthForm mode="sign-in" />);
    expect(signIn).toMatch(/type="submit"[^>]*disabled/);
  });

  it("FR-001 celebrates each fulfilled password requirement with a green tick", () => {
    const partial = renderToStaticMarkup(
      <PasswordRequirements id="password-requirements" password="A" />,
    );
    expect(partial).toContain("text-success");
    expect(partial).toContain("✓");
    expect(partial).toContain("Must include a capital letter");
    expect(partial).toContain("Must include a small letter");
    expect(partial).toContain("Must include a number");
    expect(partial).toContain("Must include a special character");

    const complete = renderToStaticMarkup(
      <PasswordRequirements id="password-requirements" password="GoodPass1!" />,
    );
    expect(complete.match(/✓/g)?.length).toBe(4);
  });

  it("FR-004 defines clear empty-state text when no delivery zones exist", () => {
    expect(EMPTY_ZONES_MESSAGE).toBe("Delivery areas are not set up yet.");
  });
});
