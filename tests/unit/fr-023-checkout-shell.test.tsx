import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn(),
}));

vi.mock("@/features/checkout/actions", () => ({
  getCheckoutPreviewAction: vi.fn(),
  getDeliveryAvailabilityAction: vi.fn(),
  createOrderAction: vi.fn(),
}));

import { CheckoutExperience } from "@/components/dashboard/checkout-experience";
import type { UserAddressView } from "@/features/addresses/types";
import type { CartItemSummary, CartSummary } from "@/features/cart/types";
import { buildCheckoutPreview } from "@/features/checkout/service";

const address: UserAddressView = {
  id: "address-1",
  label: "Home",
  area: "Yaba",
  street: "12 Herbert Macaulay Way",
  landmark: null,
  phone: "+2348012345678",
  isDefault: false,
  zoneId: "zone-1",
  createdAt: new Date("2026-12-13T10:00:00.000Z"),
  zone: { id: "zone-1", name: "Mainland", feeKobo: 150_000 },
};

const line: CartItemSummary = {
  id: "line-1",
  kind: "dish",
  itemId: "dish-1",
  name: "Jollof rice",
  detail: "2 kg bowl",
  quantity: 1,
  unitPriceKobo: 900_000,
  lineTotalKobo: 900_000,
  imageUrl: null,
  portionId: "portion-2",
  portionLabel: "2 kg",
  maxQuantity: 10,
};

const cart: CartSummary = {
  id: "cart-1",
  items: [line],
  itemCount: 1,
  subtotalKobo: 900_000,
  hasCooked: true,
  hasPantry: false,
};

const preview = buildCheckoutPreview(cart, address);

const availability = {
  date: "2026-12-19",
  dateLabel: "Saturday, 19 Dec 2026",
  windows: [
    {
      id: "window-1",
      label: "08:00-10:00",
      startTime: "08:00",
      endTime: "10:00",
      remaining: 2,
    },
  ],
};

describe("FR-023, FR-025 checkout payment design", () => {
  it("FR-023 shows the order summary, payment methods and a disabled place-order action", () => {
    const html = renderToStaticMarkup(
      <CheckoutExperience
        cart={cart}
        addresses={[address]}
        initialAddressId={address.id}
        initialPreview={preview}
        initialAvailability={availability}
        phoneVerified={true}
      />,
    );

    expect(html).toContain("Delivery address");
    expect(html).toContain("Delivery slot");
    expect(html).toContain("08:00-10:00");
    expect(html).toContain("Saturday, 19 Dec 2026");
    expect(html).toContain("Home");
    expect(html).toContain("Payment method");
    expect(html).toContain("Order summary");
    expect(html).toContain("Jollof rice");
    expect(html).toContain("Card");
    expect(html).toContain("Bank transfer");
    expect(html).toContain("USSD");
    expect(html).toContain("Bank account");
    expect(html).toContain("Cash on delivery");
    expect(html).toContain("Pay with a USSD code");
    expect(html).toContain("₦10,500.00");
    expect(html).toContain("Place order");
    expect(html).not.toContain("Checkout is not available yet.");
    expect(html).not.toContain('disabled=""');
  });

  it("FR-025 hides cash on delivery for a mixed order", () => {
    const mixedCart: CartSummary = {
      ...cart,
      items: [
        line,
        {
          ...line,
          id: "line-2",
          kind: "product",
          itemId: "product-1",
          name: "Plantain chips",
          detail: "Naija Snacks · 150 g",
          unitPriceKobo: 250_000,
          lineTotalKobo: 250_000,
          portionId: null,
          portionLabel: null,
          maxQuantity: 5,
        },
      ],
      itemCount: 2,
      subtotalKobo: 1_150_000,
      hasPantry: true,
    };

    const html = renderToStaticMarkup(
      <CheckoutExperience
        cart={mixedCart}
        addresses={[address]}
        initialAddressId={address.id}
        initialPreview={buildCheckoutPreview(mixedCart, address)}
        initialAvailability={availability}
        phoneVerified={true}
      />,
    );

    expect(html).not.toContain("Cash on delivery");
  });

  it("R32 asks for phone verification before payment", () => {
    const html = renderToStaticMarkup(
      <CheckoutExperience
        cart={cart}
        addresses={[address]}
        initialAddressId={address.id}
        initialPreview={preview}
        initialAvailability={availability}
        phoneVerified={false}
      />,
    );

    expect(html).toContain("Verify your phone number before paying.");
    expect(html).toContain('href="/verify-phone"');
  });

  it("FR-011 disables checkout until a delivery slot is chosen", () => {
    const html = renderToStaticMarkup(
      <CheckoutExperience
        cart={cart}
        addresses={[address]}
        initialAddressId={address.id}
        initialPreview={preview}
        initialAvailability={null}
        phoneVerified={true}
      />,
    );

    expect(html).toContain("Choose a delivery slot to continue.");
    expect(html).toContain('disabled=""');
  });
});
