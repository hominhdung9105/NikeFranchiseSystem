import { httpRequest } from "@/shared/api/http.js";

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== "false";

// ── Mock data — shapes match actual API response specs ────────────────────────

// Task 3.4: GET /api/franchisee/stores
// Fields: id, name, addressLine, status, managerName
const MOCK_STORES = [
  { id: "store-01", name: "Nike Store Quận 1",     addressLine: "123 Nguyễn Huệ, Quận 1, TP.HCM",       status: "Operational", managerName: "Trần Văn Manager" },
  { id: "store-02", name: "Nike Store Quận 3",     addressLine: "45 Võ Văn Tần, Quận 3, TP.HCM",        status: "Operational", managerName: "Lê Thị Manager" },
  { id: "store-03", name: "Nike Store Bình Thạnh", addressLine: "200 Đinh Bộ Lĩnh, Bình Thạnh, TP.HCM", status: "Operational", managerName: null },
];

// Task 4.8: GET /api/stores/{storeId}/inventory
// Fields: productName, sku, color, size, quantity, lowStockThreshold, isLowStock
const MOCK_INVENTORY = {
  "store-01": [
    { productName: "Nike Air Max 90",        sku: "AM90-WHT-42",  color: "White",  size: "42", quantity: 24, lowStockThreshold: 10, isLowStock: false },
    { productName: "Nike Dunk Low Retro",    sku: "DLR-BLK-41",  color: "Black",  size: "41", quantity: 8,  lowStockThreshold: 10, isLowStock: true  },
    { productName: "Nike Air Jordan 1 Mid",  sku: "AJ1M-RED-43", color: "Red",    size: "43", quantity: 15, lowStockThreshold: 8,  isLowStock: false },
    { productName: "Nike Pegasus 40",        sku: "PEG40-BLU-42", color: "Blue",  size: "42", quantity: 30, lowStockThreshold: 12, isLowStock: false },
    { productName: "Nike React Infinity Run",sku: "RIR-GRY-40",  color: "Grey",   size: "40", quantity: 5,  lowStockThreshold: 8,  isLowStock: true  },
  ],
  "store-02": [
    { productName: "Nike Air Max 90",       sku: "AM90-WHT-42",   color: "White",  size: "42", quantity: 12, lowStockThreshold: 10, isLowStock: false },
    { productName: "Nike Air Jordan 1 Mid", sku: "AJ1M-RED-43",  color: "Red",    size: "43", quantity: 3,  lowStockThreshold: 8,  isLowStock: true  },
    { productName: "Nike Air Force 1 '07",  sku: "AF107-WHT-41", color: "White",  size: "41", quantity: 20, lowStockThreshold: 10, isLowStock: false },
    { productName: "Nike ZoomX Vaporfly",   sku: "ZXV-ORG-40",   color: "Orange", size: "40", quantity: 7,  lowStockThreshold: 5,  isLowStock: false },
  ],
  "store-03": [
    { productName: "Nike Dunk Low Retro",    sku: "DLR-BLK-41",   color: "Black", size: "41", quantity: 18, lowStockThreshold: 10, isLowStock: false },
    { productName: "Nike Pegasus 40",        sku: "PEG40-BLU-42", color: "Blue",  size: "42", quantity: 9,  lowStockThreshold: 12, isLowStock: true  },
    { productName: "Nike React Infinity Run",sku: "RIR-GRY-40",   color: "Grey",  size: "40", quantity: 14, lowStockThreshold: 8,  isLowStock: false },
    { productName: "Nike Air Force 1 '07",   sku: "AF107-WHT-41", color: "White", size: "41", quantity: 6,  lowStockThreshold: 10, isLowStock: true  },
  ],
};

// Task 4.9: GET /api/products
// Fields: productVariantId, productName, sku, color, size
const MOCK_PRODUCTS = [
  { productVariantId: "pv1", productName: "Nike Air Max 90",         sku: "AM90-WHT-42",  color: "White",  size: "42" },
  { productVariantId: "pv2", productName: "Nike Dunk Low Retro",     sku: "DLR-BLK-41",  color: "Black",  size: "41" },
  { productVariantId: "pv3", productName: "Nike Air Jordan 1 Mid",   sku: "AJ1M-RED-43", color: "Red",    size: "43" },
  { productVariantId: "pv4", productName: "Nike Pegasus 40",         sku: "PEG40-BLU-42", color: "Blue",  size: "42" },
  { productVariantId: "pv5", productName: "Nike React Infinity Run", sku: "RIR-GRY-40",  color: "Grey",   size: "40" },
  { productVariantId: "pv6", productName: "Nike Air Force 1 '07",    sku: "AF107-WHT-41", color: "White", size: "41" },
  { productVariantId: "pv7", productName: "Nike ZoomX Vaporfly",     sku: "ZXV-ORG-40",  color: "Orange", size: "40" },
  { productVariantId: "pv8", productName: "Nike Free Run 5.0",       sku: "FR50-GRN-42", color: "Green",  size: "42" },
];

// Task 3.8: GET /api/franchisee/purchase-orders
// Fields per item: purchaseOrderItemId, productName, sku,
//                  requestedQuantity, approvedQuantity, receivedQuantity
// PO fields: id, code, storeId, storeName, status, note, rejectReason, createdAt, items
let _mockPOs = [
  {
    id: "po-001",
    code: "PO-2026-001",
    storeId: "store-01",
    storeName: "Nike Store Quận 1",
    createdAt: "2026-03-10T08:30:00Z",
    status: "Approved",
    note: "Hàng sắp hết, cần nhập gấp trước cuối tháng",
    rejectReason: null,
    items: [
      { purchaseOrderItemId: "i-001", productName: "Nike Dunk Low Retro",     sku: "DLR-BLK-41",  requestedQuantity: 20, approvedQuantity: 20, receivedQuantity: 0 },
      { purchaseOrderItemId: "i-002", productName: "Nike React Infinity Run", sku: "RIR-GRY-40",  requestedQuantity: 15, approvedQuantity: 15, receivedQuantity: 0 },
    ],
  },
  {
    id: "po-002",
    code: "PO-2026-002",
    storeId: "store-02",
    storeName: "Nike Store Quận 3",
    createdAt: "2026-03-12T10:15:00Z",
    status: "Rejected",
    note: "Cần bổ sung hàng mới cho mùa hè",
    rejectReason: "Số lượng yêu cầu vượt quá hạn mức tháng 3. Vui lòng điều chỉnh lại và gửi lại.",
    items: [
      { purchaseOrderItemId: "i-003", productName: "Nike Air Jordan 1 Mid", sku: "AJ1M-RED-43", requestedQuantity: 50, approvedQuantity: null, receivedQuantity: null },
      { purchaseOrderItemId: "i-004", productName: "Nike ZoomX Vaporfly",   sku: "ZXV-ORG-40",  requestedQuantity: 30, approvedQuantity: null, receivedQuantity: null },
    ],
  },
  {
    id: "po-003",
    code: "PO-2026-003",
    storeId: "store-03",
    storeName: "Nike Store Bình Thạnh",
    createdAt: "2026-03-15T16:00:00Z",
    status: "Submitted",
    note: "",
    rejectReason: null,
    items: [
      { purchaseOrderItemId: "i-005", productName: "Nike Pegasus 40",       sku: "PEG40-BLU-42", requestedQuantity: 25, approvedQuantity: null, receivedQuantity: null },
      { purchaseOrderItemId: "i-006", productName: "Nike Air Force 1 '07",  sku: "AF107-WHT-41", requestedQuantity: 20, approvedQuantity: null, receivedQuantity: null },
    ],
  },
];

let _nextPoNum = 4;

// ── API Functions ─────────────────────────────────────────────────────────────

// Task 3.4
export async function getFranchiseeStores() {
  if (USE_MOCK) {
    return new Promise((resolve) => setTimeout(() => resolve(MOCK_STORES), 400));
  }
  return httpRequest("/api/franchisee/stores");
}

// Task 4.8
export async function getStoreInventory(storeId, lowStockOnly = false) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const inv = MOCK_INVENTORY[storeId] ?? [];
        resolve(lowStockOnly ? inv.filter((i) => i.isLowStock) : inv);
      }, 300);
    });
  }
  const qs = lowStockOnly ? "?lowStockOnly=true" : "";
  return httpRequest(`/api/stores/${storeId}/inventory${qs}`);
}

// Task 4.9
export async function getProducts({ search = "", page = 1, pageSize = 50 } = {}) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const kw = search.toLowerCase();
        const list = kw
          ? MOCK_PRODUCTS.filter(
              (p) =>
                p.productName.toLowerCase().includes(kw) ||
                p.sku.toLowerCase().includes(kw)
            )
          : MOCK_PRODUCTS;
        resolve(list);
      }, 200);
    });
  }
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) params.set("search", search);
  const result = await httpRequest(`/api/products?${params.toString()}`);
  return Array.isArray(result) ? result : (result?.items ?? result?.data ?? []);
}

// Task 3.8 — list
export async function getPurchaseOrders({ storeId, status, page = 1, pageSize = 20 } = {}) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        let list = [..._mockPOs];
        if (storeId) list = list.filter((po) => po.storeId === storeId);
        if (status)  list = list.filter((po) => po.status === status);
        resolve(list);
      }, 350);
    });
  }
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (storeId) params.set("storeId", storeId);
  if (status)  params.set("status", status);
  const result = await httpRequest(`/api/franchisee/purchase-orders?${params.toString()}`);
  return Array.isArray(result) ? result : (result?.items ?? result?.data ?? []);
}

// Task 3.7 — create
// Body: { storeId, note, items: [{ productVariantId, requestedQuantity }] }
export async function createPurchaseOrder({ storeId, note, items }) {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const num = String(_nextPoNum).padStart(3, "0");
        const store = MOCK_STORES.find((s) => s.id === storeId);
        const newPo = {
          id: `po-00${_nextPoNum}`,
          code: `PO-2026-${num}`,
          storeId,
          storeName: store?.name ?? storeId,
          createdAt: new Date().toISOString(),
          status: "Submitted",
          note: note || "",
          rejectReason: null,
          items: items.map((item, idx) => ({
            purchaseOrderItemId: `i-new-${_nextPoNum}-${idx}`,
            productName: item.productName,
            sku: item.sku,
            requestedQuantity: item.requestedQuantity,
            approvedQuantity: null,
            receivedQuantity: null,
          })),
        };
        _mockPOs = [newPo, ..._mockPOs];
        _nextPoNum++;
        resolve(newPo);
      }, 500);
    });
  }
  return httpRequest("/api/franchisee/purchase-orders", {
    method: "POST",
    body: JSON.stringify({ storeId, note, items }),
  });
}
