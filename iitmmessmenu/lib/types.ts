export type MessType = {
  id: string;
  name: string;
  description?: string;
  active: boolean;
};

export type MenuItem = {
  id: string;
  day: string;
  meal: string;
  name: string;
  notes?: string;
};

export type Menu = {
  id: string;
  title: string;
  messTypeId: string;
  diet: string;
  week: string;
  source?: string;
  createdAt: string;
  updatedAt: string;
  items: MenuItem[];
};

export type FlagStatus = "open" | "accepted" | "rejected";

export type MenuFlag = {
  id: string;
  menuId: string;
  itemId?: string;
  itemName: string;
  day: string;
  meal: string;
  message: string;
  status: FlagStatus;
  createdAt: string;
  resolvedAt?: string;
};

export type Store = {
  messTypes: MessType[];
  menus: Menu[];
  flags: MenuFlag[];
};

export type DataVersion = {
  id: string;
  label: string;
  createdAt: string;
  source: string;
  menuCount: number;
  itemCount: number;
  filename: string;
};

export type VersionIndex = {
  activeVersionId?: string;
  versions: DataVersion[];
};

export type CsvRow = Record<string, string>;
