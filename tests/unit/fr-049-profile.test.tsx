import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT_LINKS,
  AccountMenu,
} from "@/components/dashboard/account-menu";
import { getProfileInitials } from "@/components/dashboard/profile-avatar";
import { AccountSection } from "@/components/dashboard/section-states";

const createdAt = new Date("2026-01-15T09:00:00.000Z");
const acknowledgedAt = new Date("2026-01-16T09:00:00.000Z");

const profile = {
  name: "Adaeze",
  email: "adaeze@example.com",
  phone: "+2348012345678",
  phoneVerifiedAt: createdAt,
  marketingOptIn: false,
  privacyAcknowledgedAt: acknowledgedAt,
  createdAt,
  emailVerifiedAt: acknowledgedAt,
};

describe("FR-049, R38 profile data access", () => {
  it("FR-049 shows the account holder the personal data stored on their profile", () => {
    const html = renderToStaticMarkup(
      <AccountSection
        account={{
          name: "Adaeze Okafor",
          email: "adaeze@example.com",
          phone: "+2348012345678",
          phoneVerifiedAt: createdAt,
          marketingOptIn: true,
          privacyAcknowledgedAt: acknowledgedAt,
          createdAt,
        }}
        addressCount={2}
      />,
    );

    expect(html).toContain("Adaeze Okafor");
    expect(html).toContain("adaeze@example.com");
    expect(html).toContain("+2348012345678");
    expect(html).toContain("Verified");
    expect(html).toContain("Member since");
    expect(html).toContain("2026");
    expect(html).toContain("Acknowledged");
    expect(html).toContain("2 addresses");
    expect(html).not.toContain('href="/verify-phone"');
  });

  it("FR-049, R32 prompts an unverified phone owner to verify at checkout", () => {
    const html = renderToStaticMarkup(
      <AccountSection
        account={{
          name: null,
          email: null,
          phone: null,
          phoneVerifiedAt: null,
          marketingOptIn: false,
        }}
      />,
    );

    expect(html).toContain("Your profile");
    expect(html).toContain("Not verified yet");
    expect(html).toContain('href="/verify-phone"');
    expect(html).toContain("Off");
    expect(html).toContain("Not acknowledged yet");
  });

  it("FR-049 account menu trigger sits beside sign out and starts collapsed", () => {
    const html = renderToStaticMarkup(<AccountMenu profile={profile} />);

    expect(html).toContain('aria-label="Open account menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("A");
    expect(html).not.toContain('id="account-panel"');
  });

  it("FR-049 account menu lists profile, orders, cart and addresses links", () => {
    expect(ACCOUNT_LINKS).toEqual([
      { label: "Profile", href: "/account" },
      { label: "Orders", href: "/orders" },
      { label: "Cart", href: "/dashboard#cart" },
      { label: "Addresses", href: "/addresses" },
    ]);
  });

  it("builds initials from the name first, then the email, then a fallback", () => {
    expect(getProfileInitials("Adaeze Okafor", "a@example.com")).toBe("AO");
    expect(getProfileInitials("  ", "adaeze@example.com")).toBe("A");
    expect(getProfileInitials(null, null)).toBe("?");
  });
});
