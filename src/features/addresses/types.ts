export type UserAddressView = {
  id: string;
  label: string;
  area: string;
  areaId?: string | null;
  areaName?: string | null;
  street: string;
  landmark: string | null;
  phone: string;
  isDefault: boolean;
  zoneId: string;
  createdAt: Date;
  zone: { id: string; name: string; feeKobo: number };
};

export type AddressInput = {
  label: string;
  area: string;
  areaId?: string;
  street: string;
  landmark?: string;
  phone?: string;
  zoneId: string;
};
