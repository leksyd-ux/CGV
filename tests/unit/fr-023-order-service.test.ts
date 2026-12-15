import { describe, expect, it, vi } from "vitest";
import type { UserAddressView } from "@/features/addresses/types";
import type {
  CartDishRecord,
  CartItemSummary,
  CartProductRecord,
  CartSummary,
} from "@/features/cart/types";
import { placeOrder, type OrderStore } from "@/features/checkout/order-service";
import type { CreateHeldOrderInput } from "@/server/db/order-repository";
import type { UserProfileSummary } from "@/server/db/user-repository";
import type { FlutterwaveGateway } from "@/server/payments/flutterwave/gateway";

const now = new Date("2026-12-16T11:00:00.000Z"); // Wed 12:00 Lagos -> Sat

const user: UserProfileSummary = {
  id: "user-1",
  supabaseUid: "00000000-0000-0000-0000-000000000001",
  email: "adaeze@example.com",
  phone: "+2348012345678",
  phoneVerifiedAt: new Date("2026-12-01T10:00:00.000Z"),
  name: "Adaeze",
  role: "CUSTOMER",
  marketingOptIn: false,
  privacyAcknowledgedAt: new Date("2026-12-01T10:00:00.000Z"),
  marketingConsentAt: null,
  onboardingCompletedAt: new Date("2026-12-01T10:00:00.000Z"),
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
};

const address: UserAddressView = {
  id: "address-1",
  label: "Home",
  area: "Yaba",
  street: "12 Herbert Macaulay Way",
  landmark: null,
  phone: "+2348012345678",
  isDefault: false,
  zoneId: "zone-1",
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  zone: { id: "zone-1", name: "Mainland", feeKobo: 150_000 },
};

const dish: CartDishRecord = {
  id: "dish-1",
  name: "Jollof rice",
  isSoldOut: false,
  portions: [{ id: "portion-1", label: "2 kg", priceKobo: 900_000 }],
};

const product: CartProductRecord = {
  id: "product-1",
  name: "Plantain chips",
  brand: "Naija Snacks",
  sizeLabel: "150 g",
  priceKobo: 1_000_000,
  imageUrl: "https://example.com/chips.jpg",
  stockQuantity: 5,
  productType: "DRY",
};

const dishLine: CartItemSummary = {
  id: "line-1",
  kind: "dish",
  itemId: dish.id,
  name: dish.name,
  detail: "2 kg bowl",
  quantity: 1,
  unitPriceKobo: 900_000,
  lineTotalKobo: 900_000,
  imageUrl: null,
  portionId: "portion-1",
  portionLabel: "2 kg",
  maxQuantity: 10,
};

const productLine: CartItemSummary = {
  id: "line-2",
  kind: "product",
  itemId: product.id,
  name: product.name,
  detail: "Naija Snacks · 150 g",
  quantity: 1,
  unitPriceKobo: 1_000_000,
  lineTotalKobo: 1_000_000,
  imageUrl: product.imageUrl,
  portionId: null,
  portionLabel: null,
  maxQuantity: 5,
};

const cart: CartSummary = {
  id: "cart-1",
  items: [dishLine, productLine],
  itemCount: 2,
  subtotalKobo: 1_900_000,
  hasCooked: true,
  hasPantry: true,
};

function store(overrides: Partial<OrderStore> = {}): OrderStore {
  return {
    findUser: vi.fn(async () => user),
    getCart: vi.fn(async () => cart),
    findAddress: vi.fn(async () => address),
    findWindow: vi.fn(async () => ({ id: "window-1", label: "12:00-14:00" })),
    findDish: vi.fn(async () => dish),
    findProduct: vi.fn(async () => product),
    createHeldOrder: vi.fn(async () => ({
      ok: true as const,
      orderId: "order-1",
    })),
    ...overrides,
  };
}

function gateway(
  overrides: Partial<FlutterwaveGateway> = {},
): FlutterwaveGateway {
  return {
    createCharge: vi.fn(async () => ({
      ok: true as const,
      data: { paymentLink: "https://pay.example/1" },
    })),
    verifyTransaction: vi.fn(async () => ({
      ok: false as const,
      error: "not used",
    })),
    ...overrides,
  };
}

describe("FR-023, FR-024 order creation", () => {
  it("FR-023 creates one held order and one payment with server totals", async () => {
    const orderStore = store();
    const paymentGateway = gateway();
    const audit = vi.fn(async () => undefined);

    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "FLUTTERWAVE_CARD",
        redirectUrl: "https://app.example/orders",
      },
      { store: orderStore, gateway: paymentGateway, now, audit },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.paymentLink).toBe("https://pay.example/1");
      expect(result.data.requiresAdminAcceptance).toBe(false);
    }

    const input = (orderStore.createHeldOrder as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0] as CreateHeldOrderInput;
    expect(input.totalKobo).toBe(2_050_000);
    expect(input.subtotalKobo).toBe(1_900_000);
    expect(input.pantrySubtotalKobo).toBe(1_000_000);
    expect(input.deliveryFeeKobo).toBe(150_000);
    expect(input.scheduledDate.toISOString()).toBe("2026-12-19T00:00:00.000Z");
    expect(input.holdExpiresAt.toISOString()).toBe("2026-12-16T11:15:00.000Z");
    expect(input.items).toHaveLength(2);
    expect(input.txRef).toMatch(/^KP-/);

    expect(paymentGateway.createCharge).toHaveBeenCalledWith(
      expect.objectContaining({ amountKobo: 2_050_000, currency: "NGN" }),
    );
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PAYMENT_CHARGE_INITIATED" }),
    );
  });

  it("FR-002 blocks an unverified phone before creating an order", async () => {
    const orderStore = store({
      findUser: vi.fn(async () => ({ ...user, phoneVerifiedAt: null })),
    });
    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "FLUTTERWAVE_CARD",
        redirectUrl: "https://app.example/orders",
      },
      { store: orderStore, gateway: gateway(), now, audit: vi.fn() },
    );

    expect(result.ok).toBe(false);
    expect(orderStore.createHeldOrder).not.toHaveBeenCalled();
  });

  it("MON-07 blocks a pantry basket below ₦10,000", async () => {
    const pantryOnly: CartSummary = {
      ...cart,
      items: [
        { ...productLine, unitPriceKobo: 500_000, lineTotalKobo: 500_000 },
      ],
      itemCount: 1,
      subtotalKobo: 500_000,
      hasCooked: false,
      hasPantry: true,
    };
    const orderStore = store({ getCart: vi.fn(async () => pantryOnly) });

    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "FLUTTERWAVE_CARD",
        redirectUrl: "https://app.example/orders",
      },
      { store: orderStore, gateway: gateway(), now, audit: vi.fn() },
    );

    expect(result.ok).toBe(false);
    expect(orderStore.createHeldOrder).not.toHaveBeenCalled();
  });

  it("FR-025 refuses COD on a mixed order", async () => {
    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "CASH_ON_DELIVERY",
        redirectUrl: "https://app.example/orders",
      },
      { store: store(), gateway: gateway(), now, audit: vi.fn() },
    );

    expect(result.ok).toBe(false);
  });

  it("FR-025 creates a COD order that waits for admin acceptance", async () => {
    const cookedOnly: CartSummary = {
      ...cart,
      items: [dishLine],
      itemCount: 1,
      subtotalKobo: 900_000,
      hasPantry: false,
    };
    const orderStore = store({ getCart: vi.fn(async () => cookedOnly) });
    const paymentGateway = gateway();

    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "CASH_ON_DELIVERY",
        redirectUrl: "https://app.example/orders",
      },
      { store: orderStore, gateway: paymentGateway, now, audit: vi.fn() },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.paymentLink).toBeNull();
      expect(result.data.requiresAdminAcceptance).toBe(true);
    }
    expect(paymentGateway.createCharge).not.toHaveBeenCalled();
    const input = (orderStore.createHeldOrder as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0] as CreateHeldOrderInput;
    expect(input.txRef).toBeNull();
  });

  it("FR-011 refuses a full delivery slot", async () => {
    const result = await placeOrder(
      {
        userId: user.id,
        addressId: address.id,
        windowId: "window-1",
        paymentMethod: "FLUTTERWAVE_CARD",
        redirectUrl: "https://app.example/orders",
      },
      {
        store: store({
          createHeldOrder: vi.fn(async () => ({
            ok: false as const,
            reason: "slot_full" as const,
          })),
        }),
        gateway: gateway(),
        now,
        audit: vi.fn(),
      },
    );

    expect(result.ok).toBe(false);
  });
});
