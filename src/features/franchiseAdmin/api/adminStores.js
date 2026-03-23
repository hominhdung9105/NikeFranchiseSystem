import { request } from "@/shared/api/http";

const USE_MOCK = String(import.meta.env.VITE_USE_MOCK_API || "true") === "true";

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_STORES = [
  {
    id: "ST-001",
    code: "ST-001",
    name: "Store Quan 1",
    addressLine: "12 Nguyen Hue",
    city: "Ho Chi Minh City",
    region: "South",
    area: 150,
    phone: "0901 234 567",
    email: "storeq1@franchise.vn",
    status: "Operational",
    createdAt: "2026-03-01T08:00:00",
  },
  {
    id: "ST-002",
    code: "ST-002",
    name: "Store Cau Giay",
    addressLine: "88 Tran Thai Tong",
    city: "Hanoi",
    region: "North",
    area: 120,
    phone: "0902 888 999",
    email: "storecaugiay@franchise.vn",
    status: "Operational",
    createdAt: "2026-03-02T08:00:00",
  },
  {
    id: "ST-003",
    code: "ST-003",
    name: "Store Hai Chau",
    addressLine: "35 Bach Dang",
    city: "Da Nang",
    region: "Central",
    area: 100,
    phone: "0903 111 222",
    email: "storehaichau@franchise.vn",
    status: "Operational",
    createdAt: "2026-03-03T08:00:00",
  },
];

const pickArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

const buildAddress = (item = {}) => {
  if (item.address) return item.address;
  if (item.fullAddress) return item.fullAddress;
  if (item.location) return item.location;

  return [item.addressLine, item.city, item.region].filter(Boolean).join(", ") || "N/A";
};

const normalizeStore = (item = {}) => ({
  id: item.id || item.storeId || item.code || item.storeCode || "",
  code: item.code || item.storeCode || item.id || item.storeId || "N/A",
  name: item.name || item.storeName || "N/A",
  address: buildAddress(item),
  addressLine: item.addressLine || item.address || "N/A",
  city: item.city || item.province || "N/A",
  region: item.region || item.zone || "N/A",
  area: item.area ?? item.squareMeters ?? null,
  manager: item.manager || item.managerName || item.storeManagerName || "N/A",
  phone: item.phone || item.phoneNumber || item.contactPhone || "N/A",
  email: item.email || item.contactEmail || item.storeEmail || "N/A",
  status: item.status || item.storeStatus || "Unknown",
  createdAt: item.createdAt || item.createdDate || null,
});

const getMockAdminStores = async () => {
  await wait();
  return MOCK_STORES.map(normalizeStore);
};

const getRealAdminStores = async () => {
  const payload = await request("/api/admin/stores");
  return pickArray(payload).map(normalizeStore);
};

export const getAdminStores = () =>
  USE_MOCK ? getMockAdminStores() : getRealAdminStores();
