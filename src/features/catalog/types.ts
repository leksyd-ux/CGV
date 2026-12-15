export type CatalogProductType = "DRY" | "WET";

export type CatalogTagRow = {
  status: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  approvedTag: { name: string; isActive: boolean } | null;
};

export type DishPortionRecord = {
  id: string;
  label: string;
  priceKobo: number;
  sortOrder: number;
  isActive: boolean;
};

export type DishRecord = {
  id: string;
  name: string;
  description: string;
  ingredients: string;
  imageUrl?: string | null;
  altText?: string | null;
  isSoldOut: boolean;
  portions: DishPortionRecord[];
  tags: CatalogTagRow[];
};

export type ProductRecord = {
  id: string;
  name: string;
  brand: string;
  origin: string;
  isImported: boolean;
  productType: CatalogProductType;
  sizeLabel: string;
  priceKobo: number;
  imageUrl: string;
  altText: string;
  sourcingNote: string | null;
  shelfLifeNote: string | null;
  stockQuantity: number;
  lowStockThreshold: number;
  categoryName: string;
  tags: CatalogTagRow[];
};

export type KitchenDish = Omit<DishRecord, "tags"> & {
  tags: string[];
};

export type PantryProduct = Omit<ProductRecord, "tags"> & {
  tags: string[];
};
