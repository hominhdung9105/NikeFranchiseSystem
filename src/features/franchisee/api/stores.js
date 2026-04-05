import { request } from "@/shared/api/http.js";

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== "false";

const PURCHASE_ORDER_STATUS_MAP = {
  1: "Draft",
  2: "Submitted",
  3: "Approved",
  4: "Shipped",
  5: "Delivered",
  6: "Rejected",
  7: "PendingFranchiseeApproval",
  8: "CancelledByFranchisee",
};

const unwrapResponse = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "API response failed");
  }

  return payload?.data ?? payload;
};

const toArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const MOCK_STORES = [
  {
    id: "store-01",
    name: "Nike Store Quan 1",
    addressLine: "123 Nguyen Hue, Quan 1, TP.HCM",
    status: "Operational",
    managerName: "Tran Van Manager",
  },
  {
    id: "store-02",
    name: "Nike Store Quan 3",
    addressLine: "45 Vo Van Tan, Quan 3, TP.HCM",
    status: "Operational",
    managerName: "Le Thi Manager",
  },
  {
    id: "store-03",
    name: "Nike Store Binh Thanh",
    addressLine: "200 Dinh Bo Linh, Binh Thanh, TP.HCM",
    status: "Operational",
    managerName: null,
  },
];

const MOCK_PRODUCTS = [
  { productVariantId: "pv1", productName: "Nike Air Max 90", sku: "AM90-WHT-42", color: "White", size: "42" },
  { productVariantId: "pv2", productName: "Nike Dunk Low Retro", sku: "DLR-BLK-41", color: "Black", size: "41" },
  { productVariantId: "pv3", productName: "Nike Air Jordan 1 Mid", sku: "AJ1M-RED-43", color: "Red", size: "43" },
  { productVariantId: "pv4", productName: "Nike Pegasus 40", sku: "PEG40-BLU-42", color: "Blue", size: "42" },
  { productVariantId: "pv5", productName: "Nike React Infinity Run", sku: "RIR-GRY-40", color: "Grey", size: "40" },
  { productVariantId: "pv6", productName: "Nike Air Force 1 '07", sku: "AF107-WHT-41", color: "White", size: "41" },
  { productVariantId: "pv7", productName: "Nike ZoomX Vaporfly", sku: "ZXV-ORG-40", color: "Orange", size: "40" },
  { productVariantId: "pv8", productName: "Nike Free Run 5.0", sku: "FR50-GRN-42", color: "Green", size: "42" },
];

const PRODUCT_BY_VARIANT_ID = new Map(MOCK_PRODUCTS.map((product) => [product.productVariantId, product]));
const PRODUCT_BY_SKU = new Map(MOCK_PRODUCTS.map((product) => [product.sku, product]));
const PRODUCT_BY_NAME = new Map(
  MOCK_PRODUCTS.map((product) => [String(product.productName || "").toLowerCase(), product])
);

const MOCK_INVENTORY = {
  "store-01": [
    { id: "inv-01", productVariantId: "pv1", quantity: 24, lowStockThreshold: 10, updatedAt: "2026-03-24T08:10:00Z" },
    { id: "inv-02", productVariantId: "pv2", quantity: 8, lowStockThreshold: 10, updatedAt: "2026-03-24T08:12:00Z" },
    { id: "inv-03", productVariantId: "pv3", quantity: 15, lowStockThreshold: 8, updatedAt: "2026-03-24T08:16:00Z" },
    { id: "inv-04", productVariantId: "pv4", quantity: 30, lowStockThreshold: 12, updatedAt: "2026-03-24T08:22:00Z" },
    { id: "inv-05", productVariantId: "pv5", quantity: 5, lowStockThreshold: 8, updatedAt: "2026-03-24T08:24:00Z" },
  ],
  "store-02": [
    { id: "inv-06", productVariantId: "pv1", quantity: 12, lowStockThreshold: 10, updatedAt: "2026-03-24T08:18:00Z" },
    { id: "inv-07", productVariantId: "pv3", quantity: 3, lowStockThreshold: 8, updatedAt: "2026-03-24T08:20:00Z" },
    { id: "inv-08", productVariantId: "pv6", quantity: 20, lowStockThreshold: 10, updatedAt: "2026-03-24T08:26:00Z" },
    { id: "inv-09", productVariantId: "pv7", quantity: 7, lowStockThreshold: 5, updatedAt: "2026-03-24T08:29:00Z" },
  ],
  "store-03": [
    { id: "inv-10", productVariantId: "pv2", quantity: 18, lowStockThreshold: 10, updatedAt: "2026-03-24T08:31:00Z" },
    { id: "inv-11", productVariantId: "pv4", quantity: 9, lowStockThreshold: 12, updatedAt: "2026-03-24T08:34:00Z" },
    { id: "inv-12", productVariantId: "pv5", quantity: 14, lowStockThreshold: 8, updatedAt: "2026-03-24T08:38:00Z" },
    { id: "inv-13", productVariantId: "pv6", quantity: 6, lowStockThreshold: 10, updatedAt: "2026-03-24T08:41:00Z" },
  ],
};

let mockPurchaseOrders = [
  {
    id: "po-000",
    code: "PO-2026-000",
    storeId: "store-01",
    storeName: "Nike Store Quan 1",
    createdAt: "2026-03-25T09:30:00Z",
    updatedAt: "2026-03-25T09:30:00Z",
    status: "Submitted",
    note: "Don hang thang 3",
    rejectReason: null,
    cancelReason: null,
    isEditable: true,
    editableUntil: "2026-03-25T10:30:00Z",
    sourceType: "Franchisee",
    totalAmount: 1200000,
    items: [
      {
        purchaseOrderItemId: "i-000-1",
        productVariantId: "pv1",
        productName: "Nike Air Max 90",
        sku: "AM90-WHT-42",
        requestedQuantity: 8,
        unitPrice: 150000,
        totalPrice: 1200000,
        approvedQuantity: null,
        receivedQuantity: null,
      },
    ],
  },
  {
    id: "po-001",
    code: "PO-2026-001",
    storeId: "store-01",
    storeName: "Nike Store Quan 1",
    createdAt: "2026-03-10T08:30:00Z",
    status: "Approved",
    note: "Hang sap het, can nhap gap truoc cuoi thang",
    rejectReason: null,
    items: [
      { purchaseOrderItemId: "i-001", productName: "Nike Dunk Low Retro", sku: "DLR-BLK-41", requestedQuantity: 20, approvedQuantity: 20, receivedQuantity: 0 },
      { purchaseOrderItemId: "i-002", productName: "Nike React Infinity Run", sku: "RIR-GRY-40", requestedQuantity: 15, approvedQuantity: 15, receivedQuantity: 0 },
    ],
  },
  {
    id: "po-002",
    code: "PO-2026-002",
    storeId: "store-02",
    storeName: "Nike Store Quan 3",
    createdAt: "2026-03-12T10:15:00Z",
    status: "Rejected",
    note: "Can bo sung hang moi cho mua he",
    rejectReason: "So luong yeu cau vuot qua han muc thang 3.",
    items: [
      { purchaseOrderItemId: "i-003", productName: "Nike Air Jordan 1 Mid", sku: "AJ1M-RED-43", requestedQuantity: 50, approvedQuantity: null, receivedQuantity: null },
      { purchaseOrderItemId: "i-004", productName: "Nike ZoomX Vaporfly", sku: "ZXV-ORG-40", requestedQuantity: 30, approvedQuantity: null, receivedQuantity: null },
    ],
  },
  {
    id: "po-003",
    code: "PO-2026-003",
    storeId: "store-03",
    storeName: "Nike Store Binh Thanh",
    createdAt: "2026-03-15T16:00:00Z",
    status: "Shipped",
    note: "",
    rejectReason: null,
    items: [
      { purchaseOrderItemId: "i-005", productVariantId: "pv4", productName: "Nike Pegasus 40", sku: "PEG40-BLU-42", requestedQuantity: 25, approvedQuantity: 25, receivedQuantity: null },
      { purchaseOrderItemId: "i-006", productVariantId: "pv6", productName: "Nike Air Force 1 '07", sku: "AF107-WHT-41", requestedQuantity: 20, approvedQuantity: 20, receivedQuantity: null },
    ],
    shippedAt: "2026-03-18T09:00:00Z",
  },
  {
    id: "po-004",
    code: "PO-2026-004",
    storeId: "store-02",
    storeName: "Nike Store Quan 3",
    createdAt: "2026-03-25T09:45:00Z",
    updatedAt: "2026-03-25T09:45:00Z",
    status: "PendingFranchiseeApproval",
    note: "",
    rejectReason: null,
    cancelReason: null,
    isEditable: true,
    editableUntil: "2026-03-25T10:45:00Z",
    sourceType: "Manager",
    totalAmount: 3000000,
    items: [
      {
        purchaseOrderItemId: "i-004-1",
        productVariantId: "pv3",
        productName: "Nike Air Jordan 1 Mid",
        sku: "AJ1M-RED-43",
        requestedQuantity: 20,
        unitPrice: 150000,
        totalPrice: 3000000,
        approvedQuantity: null,
        receivedQuantity: null,
      },
    ],
  },
];

let nextPoNumber = 4;

const normalizeStore = (store = {}) => ({
  id: store.id || store.storeId || "",
  name: store.name || store.storeName || "",
  addressLine: store.addressLine || store.address || "",
  status: store.status || "Unknown",
  managerName: store.managerName || store.manager?.fullName || "",
});

const normalizePurchaseOrderStatus = (status) => {
  if (typeof status === "number") {
    return PURCHASE_ORDER_STATUS_MAP[status] || String(status);
  }

  return String(status || "Unknown");
};

const normalizeStatusKey = (status = "") => String(status || "").replace(/[\s_-]+/g, "").toLowerCase();

const isPendingFranchiseeApprovalStatus = (status) =>
  normalizeStatusKey(status) === "pendingfranchiseeapproval";

const isSubmittedStatus = (status) => normalizeStatusKey(status) === "submitted";

const normalizeSourceType = (order = {}) => {
  const rawSource =
    order.sourceType ??
    order.source ??
    order.purchaseOrderSource ??
    order.createdByRole ??
    order.createdByType ??
    order.createdBy;

  const normalizedSource = String(rawSource || "").trim().toLowerCase();

  if (order.isManagerCreated === true || normalizedSource === "manager") {
    return "Manager";
  }

  if (order.isManagerCreated === false || normalizedSource === "franchisee") {
    return "Franchisee";
  }

  return isPendingFranchiseeApprovalStatus(order.status) ? "Manager" : "Franchisee";
};

const toMoneyNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const normalizeEditableOrderItem = (item = {}, index = 0) => {
  const product =
    PRODUCT_BY_VARIANT_ID.get(item.productVariantId) ||
    PRODUCT_BY_SKU.get(item.sku) ||
    PRODUCT_BY_NAME.get(String(item.productName || "").toLowerCase()) ||
    {};
  const productVariantId = item.productVariantId || product.productVariantId || `variant-${index + 1}`;
  const unitPrice = toMoneyNumber(item.unitPrice) ?? 0;
  const requestedQuantity = Number(item.requestedQuantity || 0);

  return {
    purchaseOrderItemId: item.purchaseOrderItemId || item.id || `item-${index + 1}`,
    productVariantId,
    productName: item.productName || item.name || product.productName || "Unknown product",
    sku: item.sku || product.sku || "",
    requestedQuantity,
    unitPrice,
    totalPrice: toMoneyNumber(item.totalPrice) ?? requestedQuantity * unitPrice,
  };
};

const normalizePurchaseOrderStatusOption = (status) => {
  if (typeof status === "number" || typeof status === "string") {
    const label = normalizePurchaseOrderStatus(status);
    return {
      id: typeof status === "number" ? status : null,
      value: label,
      label,
    };
  }

  const rawValue =
    status?.name ??
    status?.value ??
    status?.status ??
    status?.description ??
    status?.label ??
    status?.id;
  const label = String(status?.displayName || status?.label || status?.name || normalizePurchaseOrderStatus(rawValue));

  return {
    id:
      status?.id ??
      (status?.value !== null && status?.value !== undefined && Number.isFinite(Number(status.value))
        ? Number(status.value)
        : typeof rawValue === "number"
          ? rawValue
          : null),
    value: String(rawValue || ""),
    label,
  };
};

const normalizeInventoryItem = (item = {}, index = 0, storeId = "") => {
  const quantity = Number(item.quantity ?? item.stockQuantity ?? 0);
  const lowStockThreshold = Number(item.lowStockThreshold ?? item.threshold ?? 0);
  const productDetails =
    PRODUCT_BY_VARIANT_ID.get(item.productVariantId) ||
    PRODUCT_BY_VARIANT_ID.get(item.variantId) ||
    {};

  return {
    id: item.id || item.inventoryId || `${storeId || "store"}-inventory-${index + 1}`,
    storeId: item.storeId || storeId || "",
    productVariantId: item.productVariantId || item.variantId || item.product?.productVariantId || item.product?.id || "",
    productName: item.productName || item.product?.name || item.name || productDetails.productName || "Unknown product",
    sku: item.sku || item.productSku || item.product?.sku || productDetails.sku || "",
    color: item.color || item.product?.color || productDetails.color || "",
    size: item.size || item.product?.size || productDetails.size || "",
    price: Number(item.price ?? productDetails.price ?? 0),
    quantity,
    lowStockThreshold,
    updatedAt: item.updatedAt || item.lastUpdated || null,
    isLowStock:
      typeof item.isLowStock === "boolean"
        ? item.isLowStock
        : quantity <= lowStockThreshold,
  };
};

const flattenInventoryItems = (items = [], storeId = "") =>
  (Array.isArray(items) ? items : []).flatMap((item, itemIndex) => {
    if (Array.isArray(item?.variants)) {
      return item.variants.map((variant, variantIndex) =>
        normalizeInventoryItem(
          {
            ...variant,
            storeId: item.storeId || variant.storeId || storeId,
            productVariantId: variant.productVariantId || variant.variantId || "",
            productName: item.productName || variant.productName || item.name || "Unknown product",
            sku: variant.sku || item.sku || item.productSku || "",
            color: variant.color || item.color || "",
            size: variant.size || item.size || "",
            price: variant.price ?? item.price ?? 0,
            quantity: variant.quantity ?? item.quantity ?? 0,
            lowStockThreshold: variant.lowStockThreshold ?? item.lowStockThreshold ?? 0,
            updatedAt: variant.updatedAt || item.updatedAt || item.lastUpdated || null,
            isLowStock: variant.isLowStock,
          },
          variantIndex,
          item.storeId || storeId
        )
      );
    }

    return [normalizeInventoryItem(item, itemIndex, storeId)];
  });

const normalizePurchaseOrder = (order = {}) => ({
  id: order.id || order.purchaseOrderId || "",
  code: order.code || order.purchaseOrderCode || "",
  storeId: order.storeId || order.store?.id || "",
  storeName: order.storeName || order.store?.name || "",
  status: normalizePurchaseOrderStatus(order.status),
  note: order.note || "",
  rejectReason: order.rejectReason || "",
  cancelReason: order.cancelReason || "",
  sourceType: normalizeSourceType(order),
  isManagerCreated: normalizeSourceType(order) === "Manager",
  isEditable: typeof order.isEditable === "boolean" ? order.isEditable : null,
  editableUntil: order.editableUntil || null,
  totalAmount: toMoneyNumber(order.totalAmount),
  createdAt: order.createdAt || order.createdDate || null,
  updatedAt: order.updatedAt || null,
  approvedAt: order.approvedAt || null,
  shippedAt: order.shippedAt || null,
  deliveredAt: order.deliveredAt || null,
  items: Array.isArray(order.items)
    ? order.items.map((item, index) => ({
        purchaseOrderItemId: item.purchaseOrderItemId || item.id || `item-${index + 1}`,
        productVariantId:
          item.productVariantId ||
          PRODUCT_BY_SKU.get(item.sku)?.productVariantId ||
          PRODUCT_BY_NAME.get(String(item.productName || "").toLowerCase())?.productVariantId ||
          "",
        productName: item.productName || item.name || "Unknown product",
        sku: item.sku || "",
        requestedQuantity: Number(item.requestedQuantity || 0),
        unitPrice: toMoneyNumber(item.unitPrice),
        totalPrice: toMoneyNumber(item.totalPrice),
        approvedQuantity:
          item.approvedQuantity === null || item.approvedQuantity === undefined
            ? null
            : Number(item.approvedQuantity),
        receivedQuantity:
          item.receivedQuantity === null || item.receivedQuantity === undefined
            ? null
            : Number(item.receivedQuantity),
      }))
    : [],
});

const normalizePurchaseOrderEditData = (order = {}) => {
  const normalizedOrder = normalizePurchaseOrder(order);

  return {
    ...normalizedOrder,
    items: Array.isArray(order.items)
      ? order.items.map((item, index) => normalizeEditableOrderItem(item, index))
      : [],
  };
};

const normalizePurchaseOrderUpdateItems = (items = []) =>
  Array.isArray(items)
    ? items
        .map((item) => ({
          productVariantId: item.productVariantId || "",
          requestedQuantity: Number(item.requestedQuantity || 0),
        }))
        .filter((item) => item.productVariantId && item.requestedQuantity > 0)
    : [];

const applyPurchaseOrderItemPricing = (items = []) =>
  items.map((item, index) => {
    const product = PRODUCT_BY_VARIANT_ID.get(item.productVariantId) || {};
    const unitPrice = toMoneyNumber(item.unitPrice) ?? 150000;
    const requestedQuantity = Number(item.requestedQuantity || 0);

    return {
      purchaseOrderItemId: item.purchaseOrderItemId || item.id || `i-item-${index + 1}`,
      productVariantId: item.productVariantId,
      productName: item.productName || product.productName || item.productVariantId,
      sku: item.sku || product.sku || "",
      requestedQuantity,
      unitPrice,
      totalPrice: requestedQuantity * unitPrice,
      approvedQuantity:
        item.approvedQuantity === null || item.approvedQuantity === undefined
          ? null
          : Number(item.approvedQuantity),
      receivedQuantity:
        item.receivedQuantity === null || item.receivedQuantity === undefined
          ? null
          : Number(item.receivedQuantity),
    };
  });

const getPurchaseOrderTotalAmount = (items = []) =>
  items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);

const getStatusOptionsFromPayload = (payload) => {
  const data = unwrapResponse(payload);

  if (Array.isArray(data)) {
    return data.map(normalizePurchaseOrderStatusOption);
  }

  if (data && typeof data === "object") {
    return Object.entries(data).map(([id, label]) =>
      normalizePurchaseOrderStatusOption({
        id: Number(id),
        label,
      })
    );
  }

  return [];
};

const upsertInventoryReceipt = (storeId, purchaseOrderItem, updatedAt) => {
  const quantityReceived =
    purchaseOrderItem.receivedQuantity ??
    purchaseOrderItem.approvedQuantity ??
    purchaseOrderItem.requestedQuantity ??
    0;
  const product =
    PRODUCT_BY_VARIANT_ID.get(purchaseOrderItem.productVariantId) ||
    PRODUCT_BY_SKU.get(purchaseOrderItem.sku) ||
    PRODUCT_BY_NAME.get(String(purchaseOrderItem.productName || "").toLowerCase()) ||
    {};
  const productVariantId = purchaseOrderItem.productVariantId || product.productVariantId || "";

  if (!productVariantId || quantityReceived <= 0) return;

  const inventoryList = MOCK_INVENTORY[storeId] || [];
  const existingItem = inventoryList.find((inventoryItem) => inventoryItem.productVariantId === productVariantId);

  if (existingItem) {
    existingItem.quantity = Number(existingItem.quantity || 0) + Number(quantityReceived);
    existingItem.updatedAt = updatedAt;
    existingItem.isLowStock = existingItem.quantity <= Number(existingItem.lowStockThreshold || 0);
  } else {
    inventoryList.push({
      id: `inv-${storeId}-${productVariantId}`,
      productVariantId,
      quantity: Number(quantityReceived),
      lowStockThreshold: 0,
      updatedAt,
      isLowStock: false,
    });
  }

  MOCK_INVENTORY[storeId] = inventoryList;
};

export async function getFranchiseeStores() {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => resolve(MOCK_STORES.map(normalizeStore)), 300);
    });
  }

  const payload = await request("/api/franchisee/stores");
  return toArray(unwrapResponse(payload)).map(normalizeStore);
}

export async function getStoreInventory(storeId, lowStockOnly = false) {
  if (!storeId) return [];

  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const inventory = (MOCK_INVENTORY[storeId] || []).map((item, index) =>
          normalizeInventoryItem(item, index, storeId)
        );
        resolve(lowStockOnly ? inventory.filter((item) => item.isLowStock) : inventory);
      }, 250);
    });
  }

  const qs = lowStockOnly ? "?lowStockOnly=true" : "";
  const payload = await request(`/api/franchisee/stores/${storeId}/inventory${qs}`);
  const data = unwrapResponse(payload);
  const inventory = flattenInventoryItems(toArray(data), storeId);
  return lowStockOnly ? inventory.filter((item) => item.isLowStock) : inventory;
}

export async function getProducts({ search = "", page = 1, pageSize = 50 } = {}) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const keyword = search.trim().toLowerCase();
        const list = keyword
          ? MOCK_PRODUCTS.filter(
              (product) =>
                product.productName.toLowerCase().includes(keyword) ||
                product.sku.toLowerCase().includes(keyword)
            )
          : MOCK_PRODUCTS;
        resolve(list);
      }, 200);
    });
  }

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) params.set("search", search);
  const payload = await request(`/api/products?${params.toString()}`);
  return toArray(unwrapResponse(payload));
}

export async function getPurchaseOrders({ storeId, status, page = 1, pageSize = 20 } = {}) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        let list = [...mockPurchaseOrders];
        if (storeId) {
          list = list.filter((purchaseOrder) => purchaseOrder.storeId === storeId);
        }
        if (status && status !== "All") {
          list = list.filter((purchaseOrder) => purchaseOrder.status === status);
        }
        resolve(list.map(normalizePurchaseOrder));
      }, 300);
    });
  }

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (storeId) params.set("storeId", storeId);
  if (status && status !== "All") params.set("status", status);
  const payload = await request(`/api/franchisee/purchase-orders?${params.toString()}`);
  return toArray(unwrapResponse(payload)).map(normalizePurchaseOrder);
}

export async function getPurchaseOrderStatuses() {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(
          Object.entries(PURCHASE_ORDER_STATUS_MAP).map(([id, label]) =>
            normalizePurchaseOrderStatusOption({ id: Number(id), label })
          )
        );
      }, 160);
    });
  }

  const payload = await request("/api/purchase-orders/statuses");
  return getStatusOptionsFromPayload(payload);
}

export async function getPurchaseOrderById(id) {
  if (!id) return null;

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);
        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 220);
    });
  }

  const payload = await request(`/api/purchase-orders/${id}`);
  return normalizePurchaseOrder(unwrapResponse(payload));
}

export async function createPurchaseOrder({ storeId, note = "", items = [] }) {
  const normalizedItems = normalizePurchaseOrderUpdateItems(items);

  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const numberLabel = String(nextPoNumber).padStart(3, "0");
        const store = MOCK_STORES.find((entry) => entry.id === storeId);
        const purchaseOrderItems = applyPurchaseOrderItemPricing(
          normalizedItems.map((item, index) => ({
            purchaseOrderItemId: `i-new-${numberLabel}-${index + 1}`,
            ...item,
          }))
        );
        const newPurchaseOrder = {
          id: `po-${numberLabel}`,
          code: `PO-2026-${numberLabel}`,
          storeId,
          storeName: store?.name || storeId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: "Submitted",
          note,
          rejectReason: null,
          cancelReason: null,
          isEditable: true,
          editableUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          sourceType: "Franchisee",
          totalAmount: getPurchaseOrderTotalAmount(purchaseOrderItems),
          items: purchaseOrderItems,
        };

        mockPurchaseOrders = [newPurchaseOrder, ...mockPurchaseOrders];
        nextPoNumber += 1;
        resolve(normalizePurchaseOrder(newPurchaseOrder));
      }, 450);
    });
  }

  const payload = await request("/api/franchisee/purchase-orders", {
    method: "POST",
    body: JSON.stringify({
      note,
      items: normalizedItems,
    }),
  });

  return normalizePurchaseOrder(unwrapResponse(payload));
}

export async function getPurchaseOrderEditData(id, { managerOrder = false } = {}) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        if (purchaseOrder.isEditable === false) {
          reject(
            new Error(
              "This purchase order can only be edited within 60 minutes after it was created and while it is still Submitted."
            )
          );
          return;
        }

        resolve(normalizePurchaseOrderEditData(purchaseOrder));
      }, 220);
    });
  }

  const endpoint = managerOrder
    ? `/api/franchisee/purchase-orders/manager/${id}/edit-data`
    : `/api/franchisee/purchase-orders/${id}/edit-data`;
  const payload = await request(endpoint);
  return normalizePurchaseOrderEditData(unwrapResponse(payload));
}

export async function updatePurchaseOrder(id, updatePayload = {}, { managerOrder = false } = {}) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  const note = String(updatePayload?.note || "").trim();
  const items = normalizePurchaseOrderUpdateItems(updatePayload?.items);

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        if (purchaseOrder.isEditable === false) {
          reject(
            new Error(
              "This purchase order can only be edited within 60 minutes after it was created and while it is still Submitted."
            )
          );
          return;
        }

        const pricedItems = applyPurchaseOrderItemPricing(
          items.map((item, index) => {
            const existingItem = purchaseOrder.items?.find(
              (entry) => entry.productVariantId === item.productVariantId
            );
            return {
              purchaseOrderItemId:
                existingItem?.purchaseOrderItemId || `i-edit-${purchaseOrder.id}-${index + 1}`,
              ...existingItem,
              ...item,
            };
          })
        );

        purchaseOrder.note = note;
        purchaseOrder.items = pricedItems;
        purchaseOrder.updatedAt = new Date().toISOString();
        purchaseOrder.status = managerOrder ? "Submitted" : purchaseOrder.status;
        purchaseOrder.totalAmount = getPurchaseOrderTotalAmount(pricedItems);
        purchaseOrder.isEditable = true;

        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 260);
    });
  }

  const endpoint = managerOrder
    ? `/api/franchisee/purchase-orders/manager/${id}`
    : `/api/franchisee/purchase-orders/${id}`;
  const payload = await request(endpoint, {
    method: "PUT",
    body: JSON.stringify({
      note,
      items,
    }),
  });

  return normalizePurchaseOrder(unwrapResponse(payload));
}

export async function cancelPurchaseOrder(id, cancelReason) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  const normalizedCancelReason = String(cancelReason || "").trim();

  if (!normalizedCancelReason) {
    throw new Error("Cancel reason is required.");
  }

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        if (purchaseOrder.isEditable === false) {
          reject(
            new Error(
              "This purchase order can only be cancelled within 60 minutes after it was created and while it is still Submitted."
            )
          );
          return;
        }

        purchaseOrder.status = "CancelledByFranchisee";
        purchaseOrder.cancelReason = normalizedCancelReason;
        purchaseOrder.updatedAt = new Date().toISOString();
        purchaseOrder.isEditable = false;

        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 240);
    });
  }

  const payload = await request(`/api/franchisee/purchase-orders/${id}`, {
    method: "DELETE",
    body: JSON.stringify({
      cancelReason: normalizedCancelReason,
    }),
  });

  return normalizePurchaseOrder(unwrapResponse(payload));
}

export async function confirmPurchaseOrderReceipt(id, receiptPayload = {}) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  const note = String(receiptPayload?.note || "").trim();
  const receiptItems = Array.isArray(receiptPayload?.items)
    ? receiptPayload.items.map((item) => ({
        purchaseOrderItemId: item.purchaseOrderItemId || "",
        receivedQuantity: Number(item.receivedQuantity ?? 0),
      }))
    : [];

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        const updatedAt = new Date().toISOString();
        purchaseOrder.status = "Delivered";
        purchaseOrder.deliveredAt = updatedAt;
        purchaseOrder.updatedAt = updatedAt;
        purchaseOrder.isEditable = false;
        purchaseOrder.note = note || purchaseOrder.note || "";
        purchaseOrder.items = Array.isArray(purchaseOrder.items)
          ? purchaseOrder.items.map((item) => {
              const receiptItem = receiptItems.find(
                (entry) => entry.purchaseOrderItemId === (item.purchaseOrderItemId || item.id)
              );
              const receivedQuantity =
                receiptItem?.receivedQuantity ??
                item.receivedQuantity ??
                item.approvedQuantity ??
                item.requestedQuantity ??
                0;
              const normalizedItem = {
                ...item,
                receivedQuantity,
              };
              upsertInventoryReceipt(purchaseOrder.storeId, normalizedItem, updatedAt);
              return normalizedItem;
            })
          : [];

        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 260);
    });
  }

  const payload = await request(`/api/purchase-orders/${id}/confirm-receipt`, {
    method: "PATCH",
    body: JSON.stringify({
      note,
      items: receiptItems,
    }),
  });

  const data = unwrapResponse(payload);
  return data ? normalizePurchaseOrder(data) : null;
}

export async function approveFranchiseePurchaseOrder(id) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        purchaseOrder.status = "Approved";
        purchaseOrder.approvedAt = new Date().toISOString();
        purchaseOrder.updatedAt = purchaseOrder.approvedAt;
        purchaseOrder.isEditable = false;
        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 240);
    });
  }

  const payload = await request(`/api/franchisee/purchase-orders/${id}/approve`, {
    method: "PATCH",
  });

  const data = unwrapResponse(payload);
  return data ? normalizePurchaseOrder(data) : null;
}

export async function rejectFranchiseePurchaseOrder(id, rejectReason) {
  if (!id) {
    throw new Error("Purchase order id is required.");
  }

  const normalizedRejectReason = String(rejectReason || "").trim();

  if (!normalizedRejectReason) {
    throw new Error("Reject reason is required.");
  }

  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const purchaseOrder = mockPurchaseOrders.find((entry) => entry.id === id);

        if (!purchaseOrder) {
          reject(new Error("Purchase order not found."));
          return;
        }

        purchaseOrder.status = "Rejected";
        purchaseOrder.rejectReason = normalizedRejectReason;
        purchaseOrder.updatedAt = new Date().toISOString();
        purchaseOrder.isEditable = false;
        resolve(normalizePurchaseOrder(purchaseOrder));
      }, 240);
    });
  }

  const payload = await request(`/api/franchisee/purchase-orders/${id}/reject`, {
    method: "PATCH",
    body: JSON.stringify({
      rejectReason: normalizedRejectReason,
    }),
  });

  const data = unwrapResponse(payload);
  return data ? normalizePurchaseOrder(data) : null;
}


