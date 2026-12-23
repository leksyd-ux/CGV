export type CartDishPortionRecord = {
  id: string;
  label: string;
  priceKobo: number;
};

export type CartDishRecord = {
  id: string;
  name: string;
  isSoldOut: boolean;
  portions: CartDishPortionRecord[];
};

export type CartProductRecord = {
  id: string;
  name: string;
  brand: string;
  sizeLabel: string;
  priceKobo: number;
  imageUrl: string;
  stockQuantity: number;
  productType: "DRY" | "WET";
};

export type CartLineRecord = {
  id: string;
  quantity: number;
  portionId: string | null;
  portion: CartDishPortionRecord | null;
  note: string | null;
  dish: CartDishRecord | null;
  product: CartProductRecord | null;
};

export type CartRecord = {
  id: string;
  expiresAt: Date;
  items: CartLineRecord[];
};

export type CartItemSummary = {
  id: string;
  kind: "dish" | "product";
  itemId: string;
  name: string;
  detail: string;
  quantity: number;
  unitPriceKobo: number;
  lineTotalKobo: number;
  imageUrl: string | null;
  portionId: string | null;
  portionLabel: string | null;
  maxQuantity: number;
  productType: "DRY" | "WET" | null;
};

export type CartSummary = {
  id: string | null;
  items: CartItemSummary[];
  itemCount: number;
  subtotalKobo: number;
  hasCooked: boolean;
  hasPantry: boolean;
};
