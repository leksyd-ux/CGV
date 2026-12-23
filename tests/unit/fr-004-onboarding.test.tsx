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
  it("FR-004 starts onboarding on step 1 with marketing choice", () => {
    const initial = createInitialOnboardingState();
    expect(initial.step).toBe(1);
    expect(canOpenOnboardingStep(2, initial)).toBe(true);
    expect(advanceOnboardingStep(initial, 2).ok).toBe(true);
  });

  it("R39 sets marketing opt-in off by default and persists the choice", async () => {
    const initial = createInitialOnboardingState();
    expect(initial.marketingOptIn).toBe(false);
    expect(DEFAULT_MARKETING_OPT_IN).toBe(false);

    const saved = await saveMarketingChoice(
      { userId: "00000000-0000-0000-0000-000000000001", marketingOptIn: true },
      {
        updateMarketingOptIn: async (_userId: string, marketingOptIn: boolean) =>
          ({
            id: "00000000-0000-0000-0000-000000000001",
            supabaseUid: "supabase-1",
            email: "a@example.com",
            phone: null,
            phoneVerifiedAt: null,
            name: null,
            role: "CUSTOMER",
            marketingOptIn,
            privacyAcknowledgedAt: null,
            marketingConsentAt: new Date(),
            onboardingCompletedAt: null,
            createdAt: new Date(),
          }) as never,
      } as never,
    );
    expect(saved.ok).toBe(true);
  });

  it("FR-004 renders marketing step first in OnboardingWizard", () => {
    const html = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
      />,
    );
    expect(html).toContain("Marketing updates");
    expect(html).not.toContain("Privacy notice");
    expect(html).not.toContain("I have read and acknowledge this privacy notice.");
  });

  it("does not require phone verification during onboarding", () => {
    const html = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
      />,
    );
    expect(html).not.toContain("Verify your phone");
    expect(html).not.toContain("Phone verified");
    expect(html).toContain("Skip");
  });

  it("FR-004 keeps the sidebar focused on setup status", () => {
    const html = renderToStaticMarkup(
      <OnboardingWizard
        initialName={null}
        initialMarketingOptIn={false}
        zones={[]}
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
    expect(complete).toContain("text-success");
  });

  it("shows the empty-zone message used by address forms", () => {
    expect(EMPTY_ZONES_MESSAGE).toContain("Delivery areas are not set up yet.");
  });
});
