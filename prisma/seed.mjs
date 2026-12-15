import { PrismaClient } from "@prisma/client";

// FR-009, FR-021, PRD 6.5: the approved tag list is the only set the model and
// the admin may choose from. Kinds are defined by ApprovedTagKind.
const APPROVED_TAGS = [
  { name: "vegetarian", kind: "DIETARY" },
  { name: "vegan", kind: "DIETARY" },
  { name: "contains nuts", kind: "ALLERGEN" },
  { name: "contains gluten", kind: "ALLERGEN" },
  { name: "contains dairy", kind: "ALLERGEN" },
  { name: "contains egg", kind: "ALLERGEN" },
];

// PLACEHOLDER(Q4): demo menu prices, bowl sizes, and product prices are
// examples for the owner to replace before launch.
const DEMO_DISHES = [
  {
    name: "Egusi and Efo Riro Bowl",
    description:
      "Rich melon-seed egusi with Efo Riro greens, served with your choice of swallow.",
    ingredients:
      "Egusi, spinach, palm oil, onions, peppers, seasoning, assorted meat",
    portions: [
      { label: "1 L", priceKobo: 1000000, sortOrder: 0 },
      { label: "2.5 L", priceKobo: 2500000, sortOrder: 1 },
    ],
  },
  {
    name: "Jollof Rice and Chicken",
    description:
      "Smoky party-style jollof rice with grilled chicken and fried plantain.",
    ingredients:
      "Rice, tomatoes, peppers, onions, chicken, plantain, vegetable oil, seasoning",
    portions: [
      { label: "1 L", priceKobo: 850000, sortOrder: 0 },
      { label: "2.5 L", priceKobo: 2100000, sortOrder: 1 },
    ],
  },
  {
    name: "Ofada Rice and Ayamase",
    description:
      "Local Ofada rice with spicy green pepper Ayamase stew and boiled egg.",
    ingredients:
      "Ofada rice, green peppers, onions, palm oil, assorted meat, egg, seasoning",
    portions: [
      { label: "1 L", priceKobo: 950000, sortOrder: 0 },
      { label: "2.5 L", priceKobo: 2300000, sortOrder: 1 },
    ],
  },
];

const DEMO_PRODUCTS = [
  {
    name: "Semovita",
    brand: "Golden Penny",
    origin: "Nigeria",
    isImported: false,
    categoryName: "Grains and Swallows",
    sizeLabel: "1 kg",
    priceKobo: 320000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Golden Penny Semovita",
    sourcingNote: "Owner-sourced local pantry staple.",
    stockQuantity: 24,
    lowStockThreshold: 6,
  },
  {
    name: "Indomie Chicken Flavour",
    brand: "Indomie",
    origin: "Nigeria",
    isImported: false,
    categoryName: "Noodles",
    sizeLabel: "70 g",
    priceKobo: 45000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Indomie Chicken Flavour noodles",
    sourcingNote: "Owner-sourced local pantry staple.",
    stockQuantity: 60,
    lowStockThreshold: 12,
  },
  {
    name: "Peak Milk Powder",
    brand: "Peak",
    origin: "Nigeria",
    isImported: false,
    categoryName: "Dairy",
    sizeLabel: "400 g",
    priceKobo: 650000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Peak Milk Powder",
    sourcingNote: "Owner-sourced local pantry staple.",
    stockQuantity: 18,
    lowStockThreshold: 5,
  },
  {
    name: "Titus Sardines",
    brand: "Titus",
    origin: "Morocco",
    isImported: true,
    categoryName: "Canned Goods",
    sizeLabel: "125 g",
    priceKobo: 280000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Titus Sardines",
    sourcingNote: "Imported canned good; import checks are pending.",
    stockQuantity: 30,
    lowStockThreshold: 8,
  },
  {
    name: "Corn Flakes",
    brand: "Kellogg's",
    origin: "United Kingdom",
    isImported: true,
    categoryName: "Cereals",
    sizeLabel: "500 g",
    priceKobo: 750000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Kellogg's Corn Flakes",
    sourcingNote: "Imported cereal; import checks are pending.",
    stockQuantity: 12,
    lowStockThreshold: 4,
  },
  {
    name: "Hazelnut Spread",
    brand: "Nutella",
    origin: "Italy",
    isImported: true,
    categoryName: "Spreads",
    sizeLabel: "350 g",
    priceKobo: 890000,
    imageUrl: "/catalog/placeholder-product.svg",
    altText: "Placeholder image for Nutella Hazelnut Spread",
    sourcingNote: "Imported spread; import checks are pending.",
    stockQuantity: 10,
    lowStockThreshold: 4,
  },
];

const db = new PrismaClient();

for (const tag of APPROVED_TAGS) {
  await db.approvedTag.upsert({
    where: { name: tag.name },
    update: { kind: tag.kind, isActive: true },
    create: { name: tag.name, kind: tag.kind, isActive: true },
  });
}

for (const dish of DEMO_DISHES) {
  const legacyPrices = {
    price1KgKobo: dish.portions[0].priceKobo,
    price2KgKobo: dish.portions[dish.portions.length - 1].priceKobo,
  };
  const existing = await db.dish.findFirst({
    where: { name: dish.name },
    select: { id: true },
  });
  const saved = existing
    ? await db.dish.update({
        where: { id: existing.id },
        data: {
          description: dish.description,
          ingredients: dish.ingredients,
          ...legacyPrices,
          isPublished: true,
          isSoldOut: false,
        },
        select: { id: true },
      })
    : await db.dish.create({
        data: {
          name: dish.name,
          description: dish.description,
          ingredients: dish.ingredients,
          ...legacyPrices,
          isPublished: true,
          isSoldOut: false,
        },
        select: { id: true },
      });

  for (const portion of dish.portions) {
    await db.dishPortion.upsert({
      where: {
        dishId_label: { dishId: saved.id, label: portion.label },
      },
      update: {
        priceKobo: portion.priceKobo,
        sortOrder: portion.sortOrder,
        isActive: true,
      },
      create: {
        dishId: saved.id,
        label: portion.label,
        priceKobo: portion.priceKobo,
        sortOrder: portion.sortOrder,
      },
    });
  }
}

for (const product of DEMO_PRODUCTS) {
  const category = await db.category.upsert({
    where: { name: product.categoryName },
    update: { productType: "DRY" },
    create: { name: product.categoryName, productType: "DRY" },
    select: { id: true },
  });
  const existing = await db.product.findFirst({
    where: { name: product.name, brand: product.brand },
    select: { id: true },
  });
  const data = {
    name: product.name,
    brand: product.brand,
    origin: product.origin,
    isImported: product.isImported,
    productType: "DRY",
    categoryId: category.id,
    sizeLabel: product.sizeLabel,
    priceKobo: product.priceKobo,
    imageUrl: product.imageUrl,
    altText: product.altText,
    sourcingNote: product.sourcingNote,
    shelfLifeNote: null,
    stockQuantity: product.stockQuantity,
    lowStockThreshold: product.lowStockThreshold,
    isPublished: true,
  };

  if (existing) {
    await db.product.update({ where: { id: existing.id }, data });
  } else {
    await db.product.create({ data });
  }
}

await db.$disconnect();
