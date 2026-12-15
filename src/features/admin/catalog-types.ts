import type { ProductType } from "@prisma/client";

export type AdminDishPortion = {
  id: string;
  label: string;
  priceKobo: number;
  sortOrder: number;
  isActive: boolean;
};

export type AdminDish = {
  id: string;
  name: string;
  description: string;
  ingredients: string;
  imageUrl: string | null;
  altText: string | null;
  isPublished: boolean;
  isSoldOut: boolean;
  portions: AdminDishPortion[];
};

export type AdminProduct = {
  id: string;
  name: string;
  brand: string;
  origin: string;
  isImported: boolean;
  productType: ProductType;
  categoryName: string;
  sizeLabel: string;
  priceKobo: number;
  imageUrl: string;
  altText: string;
  sourcingNote: string | null;
  shelfLifeNote: string | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isPublished: boolean;
};
