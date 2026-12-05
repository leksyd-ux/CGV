import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/server/auth/supabase", () => ({
  createSupabaseServerClient: async () => ({
    ok: false as const,
    error: "Authentication service is not configured yet.",
  }),
}));

import DashboardPage from "@/app/(customer)/dashboard/page";
import {
  DASHBOARD_NAV_ITEMS,
  DashboardNav,
} from "@/components/dashboard/dashboard-nav";
import {
  AccountSection,
  AddressesEmptySection,
  KitchenEmptySection,
  OrdersEmptySection,
  PantryEmptySection,
} from "@/components/dashboard/section-states";

describe("R30 and DS-22 dashboard shell", () => {
  it("R30 redirects /dashboard to /sign-in when there is no session", async () => {
    await expect(DashboardPage()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirectMock).toHaveBeenCalledWith("/sign-in");
  });

  it("renders navigation items in the required order", () => {
    expect(DASHBOARD_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Kitchen",
      "Pantry",
      "Orders",
      "Addresses",
      "Account",
    ]);

    const html = renderToStaticMarkup(<DashboardNav activeSection="kitchen" />);
    expect(html).toContain('href="/kitchen"');
    expect(html).toContain('href="/pantry"');
    expect(html).toContain('href="/orders"');
    expect(html).toContain('href="/addresses"');
    expect(html).toContain('href="/account"');
  });

  it("renders Kitchen empty state with no action", () => {
    const html = renderToStaticMarkup(<KitchenEmptySection />);
    expect(html).toContain("Kitchen");
    expect(html).toContain("The menu is not published yet.");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("₦");
  });

  it("renders Pantry empty state with no action", () => {
    const html = renderToStaticMarkup(<PantryEmptySection />);
    expect(html).toContain("Pantry");
    expect(html).toContain("The catalog is not published yet.");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("₦");
  });

  it("renders Orders empty state with no action", () => {
    const html = renderToStaticMarkup(<OrdersEmptySection />);
    expect(html).toContain("Orders");
    expect(html).toContain("You have no orders yet.");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("₦");
  });

  it("renders Addresses empty state with disabled Add address button and reason", () => {
    const html = renderToStaticMarkup(<AddressesEmptySection />);
    expect(html).toContain("Addresses");
    expect(html).toContain("No saved addresses.");
    expect(html).toContain("Add address");
    expect(html).toContain("disabled");
    expect(html).toContain("Delivery areas are not set up yet.");
  });

  it("renders Account section with session fields and deferred verify-phone CTA", () => {
    const html = renderToStaticMarkup(
      <AccountSection
        account={{
          name: "Adaeze",
          email: "adaeze@example.com",
          phone: null,
          phoneVerifiedAt: null,
          marketingOptIn: false,
        }}
      />,
    );
    expect(html).toContain("Adaeze");
    expect(html).toContain("adaeze@example.com");
    expect(html).toContain("Not verified yet");
    expect(html).toContain('href="/verify-phone"');
    expect(html).toContain("Off");
  });

  it("renders loading and error states cleanly without raw stack traces", () => {
    const loadingHtml = renderToStaticMarkup(
      <KitchenEmptySection state="loading" />,
    );
    expect(loadingHtml).toContain("Loading...");

    const errorHtml = renderToStaticMarkup(
      <PantryEmptySection state="error" />,
    );
    expect(errorHtml).toContain("Something went wrong loading this section.");
  });
});
