import type { CartItemSummary } from "@/features/cart/types";

export type CheckoutPreview = {
  items: CartItemSummary[];
  itemCount: number;
  subtotalKobo: number;
  cookedSubtotalKobo: number;
  pantrySubtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  hasCooked: boolean;
  hasPantry: boolean;
  codEligible: boolean;
  cookedMinimumMet: boolean;
  pantryMinimumMet: boolean;
  freeDelivery: boolean;
};

export type DeliveryWindowOption = {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  remaining: number;
};

export type DeliveryAvailability = {
  date: string;
  dateLabel: string;
  windows: DeliveryWindowOption[];
};

export type PlacedOrder = {
  orderId: string;
  orderNumber: string;
  totalKobo: number;
  paymentMethod: PaymentMethodKey;
  paymentLink: string | null;
  requiresAdminAcceptance: boolean;
};

export type PaymentMethodKey =
  | "FLUTTERWAVE_CARD"
  | "FLUTTERWAVE_TRANSFER"
  | "FLUTTERWAVE_USSD"
  | "FLUTTERWAVE_BANK_ACCOUNT"
  | "CASH_ON_DELIVERY";
