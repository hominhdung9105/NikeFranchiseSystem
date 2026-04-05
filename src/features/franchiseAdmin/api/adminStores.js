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

const MOCK_STORE_INVENTORY = {
  "ST-001": [
    {
      id: "INV-ST001-001",
      storeId: "ST-001",
      productVariantId: "VAR-AF1-WHITE-8",
      productName: "Nike Air Force 1 '07",
      sku: "CW2288-111-8-WhiteWhite",
      color: "White/White",
      size: "8",
      quantity: 42,
      lowStockThreshold: 10,
      updatedAt: "2026-03-28T10:00:00",
    },
    {
      id: "INV-ST001-002",
      storeId: "ST-001",
      productVariantId: "VAR-AF1-WHITE-9",
      productName: "Nike Air Force 1 '07",
      sku: "CW2288-111-9-WhiteWhite",
      color: "White/White",
      size: "9",
      quantity: 36,
      lowStockThreshold: 10,
      updatedAt: "2026-03-28T10:00:00",
    },
  ],
  "ST-002": [
    {
      id: "INV-ST002-001",
      storeId: "ST-002",
      productVariantId: "VAR-AM90-BLACK-8",
      productName: "Nike Air Max 90",
      sku: "CN8490-100-8-BlackWhite",
      color: "Black/White",
      size: "8",
      quantity: 18,
      lowStockThreshold: 8,
      updatedAt: "2026-03-29T11:30:00",
    },
  ],
  "ST-003": [],
};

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

const normalizeStoreInventoryItem = (item = {}, index = 0, storeId = "") => {
  const quantity = Number(item.quantity ?? item.stockQuantity ?? 0);
  const lowStockThreshold = Number(item.lowStockThreshold ?? item.threshold ?? 0);

  return {
    id:
      item.id ||
      item.inventoryId ||
      `${item.storeId || storeId || "store"}-${item.productVariantId || item.variantId || index + 1}`,
    storeId: item.storeId || storeId || "",
    productVariantId: item.productVariantId || item.variantId || "",
    productName: item.productName || item.name || "N/A",
    sku: item.sku || item.productSku || "N/A",
    color: item.color || item.colorName || "-",
    size: item.size || item.sizeName || "-",
    price: Number(item.price ?? 0),
    quantity,
    lowStockThreshold,
    isLowStock: Boolean(item.isLowStock ?? quantity <= lowStockThreshold),
    updatedAt: item.updatedAt || item.lastUpdatedAt || null,
  };
};

const flattenStoreInventoryItems = (items = [], fallbackStoreId = "") =>
  (Array.isArray(items) ? items : []).flatMap((item, itemIndex) => {
    if (Array.isArray(item?.variants)) {
      return item.variants.map((variant, variantIndex) =>
        normalizeStoreInventoryItem(
          {
            ...variant,
            storeId: item.storeId || variant.storeId || fallbackStoreId,
            productVariantId: variant.productVariantId || variant.variantId || "",
            productName: item.productName || variant.productName || item.name || "N/A",
            sku: variant.sku || item.sku || item.productSku || "N/A",
            color: variant.color || variant.colorName || item.color || item.colorName || "-",
            size: variant.size || variant.sizeName || item.size || item.sizeName || "-",
            price: variant.price ?? item.price ?? 0,
            quantity: variant.quantity ?? item.quantity ?? 0,
            lowStockThreshold: variant.lowStockThreshold ?? item.lowStockThreshold ?? 0,
            updatedAt: variant.updatedAt || item.updatedAt || item.lastUpdatedAt || null,
            isLowStock: variant.isLowStock,
          },
          variantIndex,
          item.storeId || fallbackStoreId
        )
      );
    }

    return [normalizeStoreInventoryItem(item, itemIndex, fallbackStoreId)];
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

const getMockAdminStoreInventory = async (storeId, params = {}) => {
  await wait();
  const page = Number(params.page || 1);
  const pageSize = Number(params.pageSize || 20);
  const items = (MOCK_STORE_INVENTORY[storeId] || []).map(normalizeStoreInventoryItem);
  const startIndex = (page - 1) * pageSize;
  const pagedItems = items.slice(startIndex, startIndex + pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  return {
    items: pagedItems,
    page,
    pageSize,
    totalCount: items.length,
    totalPages,
    hasPrevious: page > 1,
    hasNext: page < totalPages,
  };
};

const getRealAdminStoreInventory = async (storeId, params = {}) => {
  const page = Number(params.page || 1);
  const pageSize = Number(params.pageSize || 20);
  const payload = await request(`/api/admin/stores/${storeId}/inventory`, {
    page,
    pageSize,
  });
  const data = payload?.data || payload || {};
  const items = flattenStoreInventoryItems(pickArray(data), storeId);
  const totalCount = Number(data.totalCount ?? data.total ?? items.length ?? 0);
  const totalPages = Number(
    data.totalPages ?? (pageSize > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1)
  );

  return {
    items,
    page: Number(data.page ?? page),
    pageSize: Number(data.pageSize ?? pageSize),
    totalCount,
    totalPages,
    hasPrevious: Boolean(data.hasPrevious ?? page > 1),
    hasNext: Boolean(data.hasNext ?? page < totalPages),
  };
};

export const getAdminStoreInventory = (storeId, params = {}) =>
  USE_MOCK ? getMockAdminStoreInventory(storeId, params) : getRealAdminStoreInventory(storeId, params);

