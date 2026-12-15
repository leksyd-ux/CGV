export type AdminZone = {
  id: string;
  name: string;
  feeKobo: number;
  isActive: boolean;
  windowCount: number;
  areaCount: number;
  addressCount: number;
};

export type AdminArea = {
  id: string;
  zoneId: string;
  name: string;
  isActive: boolean;
  addressCount: number;
};

export type AdminWindow = {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

export type AdminCapacityRow = {
  windowId: string;
  label: string;
  startTime: string;
  endTime: string;
  capacity: number;
  reserved: number;
};
