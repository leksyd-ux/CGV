import type { ProductType } from "@prisma/client";
import type { AdminDish, AdminProduct } from "@/features/admin/catalog-types";
import type { DishInput, ProductInput } from "@/features/admin/schemas";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";

const adminDishSelect = {
  id: true,
  name: true,
  description: true,
  ingredients: true,
  imageUrl: true,
  altText: true,
  isPublished: true,
  isSoldOut: true,
  portions: {
    select: {
      id: true,
      label: true,
      priceKobo: true,
      sortOrder: true,
      isActive: true,
    },
    orderBy: { sortOrder: "asc" },
  },
} as const;

const adminProductSelect = {
  id: true,
  name: true,
  brand: true,
  origin: true,
  isImported: true,
  productType: true,
  sizeLabel: true,
  priceKobo: true,
  imageUrl: true,
  altText: true,
  sourcingNote: true,
  shelfLifeNote: true,
  stockQuantity: true,
  lowStockThreshold: true,
  isPublished: true,
  category: { select: { name: true } },
} as const;

function withCategoryName(
  product: Awaited<ReturnType<typeof findAdminProductRow>>,
): AdminProduct | null {
  if (!product) return null;
  const { category, ...rest } = product;
  return { ...rest, categoryName: category.name };
}

async function findAdminProductRow(productId: string) {
  return db.product.findUnique({
    where: { id: productId },
    select: adminProductSelect,
  });
}

function legacyPrices(portions: DishInput["portions"]): {
  price1KgKobo: number;
  price2KgKobo: number;
} {
  const ordered = [...portions].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  const first = ordered[0]?.priceKobo ?? 0;
  const last = ordered[ordered.length - 1]?.priceKobo ?? first;
  return { price1KgKobo: first, price2KgKobo: last };
}

export async function listAdminDishes(): Promise<AdminDish[]> {
  return db.dish.findMany({
    select: adminDishSelect,
    orderBy: { name: "asc" },
  });
}

export async function listAdminProducts(): Promise<AdminProduct[]> {
  const products = await db.product.findMany({
    select: adminProductSelect,
    orderBy: { name: "asc" },
  });
  return products.map(({ category, ...product }) => ({
    ...product,
    categoryName: category.name,
  }));
}

export async function findAdminDishById(
  dishId: string,
): Promise<AdminDish | null> {
  return db.dish.findUnique({
    where: { id: dishId },
    select: adminDishSelect,
  });
}

export async function findAdminProductById(
  productId: string,
): Promise<AdminProduct | null> {
  return withCategoryName(await findAdminProductRow(productId));
}

export async function createDishWithPortions(
  input: DishInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const dish = await tx.dish.create({
      data: {
        name: input.name,
        description: input.description,
        ingredients: input.ingredients,
        imageUrl: input.imageUrl || null,
        altText: input.altText || null,
        isPublished: input.isPublished,
        isSoldOut: input.isSoldOut,
        ...legacyPrices(input.portions),
        portions: {
          create: input.portions.map((portion, index) => ({
            label: portion.label,
            priceKobo: portion.priceKobo,
            sortOrder: portion.sortOrder ?? index,
          })),
        },
      },
      select: { id: true },
    });

    // R19: AI work is queued, never run inside the save request.
    await tx.aiJob.create({
      data: { itemType: "DISH", itemId: dish.id },
    });

    // R27: the catalog change and its audit row commit together.
    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "CATALOG_DISH_CREATED",
        targetType: "Dish",
        targetId: dish.id,
        after: {
          name: input.name,
          isPublished: input.isPublished,
          isSoldOut: input.isSoldOut,
          portions: input.portions.map((portion) => ({
            label: portion.label,
            priceKobo: portion.priceKobo,
          })),
        },
      },
      tx,
    );

    return dish;
  });
}

export async function updateDishWithPortions(
  dishId: string,
  input: DishInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const existing = await tx.dish.findUnique({
      where: { id: dishId },
      select: {
        id: true,
        portions: {
          select: { id: true, label: true },
        },
      },
    });
    if (!existing) {
      throw new Error("Dish not found.");
    }

    await tx.dish.update({
      where: { id: dishId },
      data: {
        name: input.name,
        description: input.description,
        ingredients: input.ingredients,
        imageUrl: input.imageUrl || null,
        altText: input.altText || null,
        isPublished: input.isPublished,
        isSoldOut: input.isSoldOut,
        ...legacyPrices(input.portions),
      },
    });

    const claimedIds = new Set(
      input.portions.flatMap((portion) => (portion.id ? [portion.id] : [])),
    );
    const touchedIds = new Set<string>();
    for (const [index, portion] of input.portions.entries()) {
      const sortOrder = portion.sortOrder ?? index;
      const byId = portion.id
        ? existing.portions.find((row) => row.id === portion.id)
        : undefined;
      const byLabel = existing.portions.find(
        (row) =>
          !claimedIds.has(row.id) &&
          row.label.toLowerCase() === portion.label.toLowerCase(),
      );
      const target = byId ?? byLabel;

      if (target) {
        await tx.dishPortion.update({
          where: { id: target.id },
          data: {
            label: portion.label,
            priceKobo: portion.priceKobo,
            sortOrder,
            isActive: true,
          },
        });
        touchedIds.add(target.id);
      } else {
        const created = await tx.dishPortion.create({
          data: {
            dishId,
            label: portion.label,
            priceKobo: portion.priceKobo,
            sortOrder,
          },
          select: { id: true },
        });
        touchedIds.add(created.id);
      }
    }

    const staleIds = existing.portions
      .map((portion) => portion.id)
      .filter((id) => !touchedIds.has(id));
    if (staleIds.length > 0) {
      // R18: keep referenced portions for history instead of deleting them.
      await tx.dishPortion.updateMany({
        where: { id: { in: staleIds } },
        data: { isActive: false },
      });
    }

    // R19: AI work is queued, never run inside the save request.
    await tx.aiJob.create({
      data: { itemType: "DISH", itemId: dishId },
    });

    // R27: the catalog change and its audit row commit together.
    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "CATALOG_DISH_UPDATED",
        targetType: "Dish",
        targetId: dishId,
        after: {
          name: input.name,
          isPublished: input.isPublished,
          isSoldOut: input.isSoldOut,
          portions: input.portions.map((portion) => ({
            label: portion.label,
            priceKobo: portion.priceKobo,
          })),
        },
      },
      tx,
    );

    return { id: dishId };
  });
}

export async function createProduct(
  input: ProductInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const category = await tx.category.upsert({
      where: { name: input.categoryName },
      update: { productType: input.productType },
      create: {
        name: input.categoryName,
        productType: input.productType,
      },
      select: { id: true },
    });

    const product = await tx.product.create({
      data: {
        name: input.name,
        brand: input.brand,
        origin: input.origin,
        isImported: input.isImported,
        productType: input.productType,
        categoryId: category.id,
        sizeLabel: input.sizeLabel,
        priceKobo: input.priceKobo,
        imageUrl: input.imageUrl,
        altText: input.altText,
        sourcingNote: input.sourcingNote || null,
        shelfLifeNote: input.shelfLifeNote || null,
        stockQuantity: input.stockQuantity,
        lowStockThreshold: input.lowStockThreshold,
        isPublished: input.isPublished,
      },
      select: { id: true },
    });

    await tx.aiJob.create({
      data: { itemType: "PRODUCT", itemId: product.id },
    });

    // R27: the catalog change and its audit row commit together.
    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "CATALOG_PRODUCT_CREATED",
        targetType: "Product",
        targetId: product.id,
        after: {
          name: input.name,
          isPublished: input.isPublished,
          productType: input.productType,
          priceKobo: input.priceKobo,
          stockQuantity: input.stockQuantity,
        },
      },
      tx,
    );

    return product;
  });
}

export async function updateProduct(
  productId: string,
  input: ProductInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const category = await tx.category.upsert({
      where: { name: input.categoryName },
      update: { productType: input.productType },
      create: {
        name: input.categoryName,
        productType: input.productType,
      },
      select: { id: true },
    });

    await tx.product.update({
      where: { id: productId },
      data: {
        name: input.name,
        brand: input.brand,
        origin: input.origin,
        isImported: input.isImported,
        productType: input.productType,
        categoryId: category.id,
        sizeLabel: input.sizeLabel,
        priceKobo: input.priceKobo,
        imageUrl: input.imageUrl,
        altText: input.altText,
        sourcingNote: input.sourcingNote || null,
        shelfLifeNote: input.shelfLifeNote || null,
        stockQuantity: input.stockQuantity,
        lowStockThreshold: input.lowStockThreshold,
        isPublished: input.isPublished,
      },
    });

    await tx.aiJob.create({
      data: { itemType: "PRODUCT", itemId: productId },
    });

    // R27: the catalog change and its audit row commit together.
    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "CATALOG_PRODUCT_UPDATED",
        targetType: "Product",
        targetId: productId,
        after: {
          name: input.name,
          isPublished: input.isPublished,
          productType: input.productType,
          priceKobo: input.priceKobo,
          stockQuantity: input.stockQuantity,
        },
      },
      tx,
    );

    return { id: productId };
  });
}

export async function listCategoryNames(productType: ProductType) {
  return db.category.findMany({
    where: { productType },
    select: { name: true },
    orderBy: { name: "asc" },
  });
}

export async function listPendingTagsForItem(item: {
  dishId?: string;
  productId?: string;
}) {
  return db.itemTag.findMany({
    where: {
      status: "PENDING_REVIEW",
      ...(item.dishId ? { dishId: item.dishId } : {}),
      ...(item.productId ? { productId: item.productId } : {}),
    },
    select: {
      id: true,
      suggestedName: true,
      confidence: true,
      reasoningShort: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}
