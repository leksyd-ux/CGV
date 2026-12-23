import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CartDrawer } from "@/components/dashboard/cart-drawer";
import { DASHBOARD_NAV_ITEMS } from "@/components/dashboard/dashboard-nav";
import { DashboardServiceGrid } from "@/components/dashboard/dashboard-service-grid";
import { KitchenCatalog } from "@/components/dashboard/kitchen-catalog";
import { PantryCatalog } from "@/components/dashboard/pantry-catalog";
import type { CartSummary } from "@/features/cart/types";
import type { KitchenDish, PantryProduct } from "@/features/catalog/types";

const dish: KitchenDish = {
  id: "dish-1",
  name: "Efo riro",
  description: "Rich spinach stew.",
  ingredients: "Spinach, pepper, palm oil, fish",
  portions: [
    {
      id: "portion-1",
      label: "1 L",
      priceKobo: 450_000,
      sortOrder: 0,
      isActive: true,
    },
    {
      id: "portion-2",
      label: "2.5 L",
      priceKobo: 1_125_000,
      sortOrder: 1,
      isActive: true,
    },
  ],
  isSoldOut: false,
  tags: ["contains fish"],
};

const product: PantryProduct = {
  id: "product-1",
  name: "Plantain chips",
  brand: "Naija Snacks",
  origin: "Nigeria",
  isImported: false,
  productType: "DRY",
  sizeLabel: "150 g",
  priceKobo: 250_000,
  imageUrl: "https://example.com/chips.jpg",
  altText: "A bag of plantain chips",
  sourcingNote: null,
  shelfLifeNote: null,
  stockQuantity: 5,
  lowStockThreshold: 5,
  categoryName: "Snacks",
  tags: ["vegan"],
};

const cart: CartSummary = {
  id: "cart-1",
  itemCount: 5,
  subtotalKobo: 3_000_000,
  hasCooked: true,
  hasPantry: true,
  items: [
    {
      id: "line-1",
      kind: "dish",
      itemId: "dish-1",
      name: "Efo riro",
      detail: "2.5 L bowl",
      quantity: 2,
      unitPriceKobo: 1_125_000,
      lineTotalKobo: 2_250_000,
      imageUrl: null,
      portionId: "portion-2",
      portionLabel: "2.5 L",
      maxQuantity: 10,
      productType: null,
    },
    {
      id: "line-2",
      kind: "product",
      itemId: "product-1",
      name: "Plantain chips",
      detail: "Naija Snacks · 150 g",
      quantity: 3,
      unitPriceKobo: 250_000,
      lineTotalKobo: 750_000,
      imageUrl: "https://example.com/chips.jpg",
      portionId: null,
      portionLabel: null,
      maxQuantity: 5,
      productType: "DRY",
    },
  ],
};

describe("FR-008, FR-009, FR-010 kitchen dashboard", () => {
  it("FR-008, FR-009, FR-010 shows dish details, both prices, tags and add controls", () => {
    const html = renderToStaticMarkup(
      <KitchenCatalog
        dishes={[dish]}
        pending={false}
        onAdd={() => undefined}
      />,
    );

    expect(html).toContain("Efo riro");
    expect(html).toContain("Rich spinach stew.");
    expect(html).toContain("Spinach, pepper, palm oil, fish");
    expect(html).toContain("₦4,500.00");
    expect(html).toContain("₦11,250.00");
    expect(html).toContain("contains fish");
    expect(html).toContain("Add to cart · ₦4,500.00");
    expect(html).toContain("Efo riro quantity");
    expect(html).toContain('aria-pressed="true"');
  });
});

describe("FR-016, FR-017 pantry dashboard", () => {
  it("FR-016, FR-017 shows product fields and a stock-aware add button", () => {
    const html = renderToStaticMarkup(
      <PantryCatalog
        products={[product]}
        pending={false}
        onAdd={() => undefined}
      />,
    );

    expect(html).toContain("Plantain chips");
    expect(html).toContain("Naija Snacks");
    expect(html).toContain("150 g");
    expect(html).toContain("Nigeria");
    expect(html).toContain("₦2,500.00");
    expect(html).toContain("A bag of plantain chips");
    expect(html).toContain("vegan");
    expect(html).toContain("Only 5 left");
    expect(html).toContain("Add to cart");
  });
});

describe("Dashboard service choices and cart", () => {
  it("keeps primary navigation to Kitchen and Pantry", () => {
    expect(DASHBOARD_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Kitchen",
      "Pantry",
    ]);
  });

  it("shows only Kitchen and Pantry as the main dashboard choices", () => {
    const html = renderToStaticMarkup(
      <DashboardServiceGrid dishCount={2} productCount={3} />,
    );

    expect(html).toContain("Kitchen");
    expect(html).toContain("Pantry");
    expect(html).toContain('href="/kitchen"');
    expect(html).toContain('href="/pantry"');
    expect(html).toContain("2 meals");
    expect(html).toContain("3 products");
    expect(html).not.toContain("Orders");
    expect(html).not.toContain("Addresses");
    expect(html).not.toContain("Account");
  });

  it("FR-022, R1 shows mixed cart items and the kobo subtotal", () => {
    const html = renderToStaticMarkup(
      <CartDrawer
        cart={cart}
        pending={false}
        onSetQuantity={() => undefined}
        onRemove={() => undefined}
        onClear={() => undefined}
      />,
    );

    expect(html).toContain("Efo riro");
    expect(html).toContain("2.5 L bowl");
    expect(html).toContain("Plantain chips");
    expect(html).toContain("5 items");
    expect(html).toContain("₦30,000.00");
    expect(html).toContain("Remove");
  });
});
