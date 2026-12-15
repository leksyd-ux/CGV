import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn(),
}));

vi.mock("@/features/addresses/actions", () => ({
  createAddressAction: vi.fn(),
  updateAddressAction: vi.fn(),
  deleteAddressAction: vi.fn(),
}));

import { AddressBook } from "@/components/dashboard/address-book";

describe("FR-004 address book", () => {
  it("FR-004 shows the empty state and disables add when no zones exist", () => {
    const html = renderToStaticMarkup(
      <AddressBook initialAddresses={[]} zones={[]} defaultPhone="+234" />,
    );

    expect(html).toContain("No saved addresses.");
    expect(html).toContain("Add address");
    expect(html).toContain("Delivery areas are not set up yet.");
    expect(html).toContain('disabled=""');
  });

  it("FR-004 shows the empty state and an enabled add control when zones exist", () => {
    const html = renderToStaticMarkup(
      <AddressBook
        initialAddresses={[]}
        zones={[{ id: "zone-1", name: "Mainland" }]}
        defaultPhone="+234"
      />,
    );

    expect(html).toContain("No saved addresses.");
    expect(html).toContain("0 of 5 used");
    expect(html).not.toContain("Delivery areas are not set up yet.");
  });
});
