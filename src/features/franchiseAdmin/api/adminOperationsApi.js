import { request } from "@/shared/api/http";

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

const pickArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

const pickPaged = (payload = {}) => {
  const data = payload?.data || payload;
  const items = pickArray(data);
  const totalCount = Number(data?.totalCount ?? data?.total ?? items.length ?? 0);
  const page = Number(data?.page ?? 1);
  const pageSize = Number(data?.pageSize ?? items.length ?? 0);
  const totalPages = Number(
    data?.totalPages ?? (pageSize > 0 ? Math.ceil(totalCount / pageSize) : 1),
  );

  return {
    raw: data,
    items,
    totalCount,
    page,
    pageSize,
    totalPages,
    hasPrevious: Boolean(data?.hasPrevious ?? page > 1),
    hasNext: Boolean(data?.hasNext ?? page < totalPages),
  };
};

const normalizePurchaseOrderStatus = (status) => {
  if (typeof status === "number") {
    return PURCHASE_ORDER_STATUS_MAP[status] || String(status);
  }

  return String(status || "Unknown");
};

const normalizeInventoryItem = (item = {}) => ({
  id: item.id || "",
  storeId: item.storeId || "",
  productVariantId: item.productVariantId || "",
  quantity: Number(item.quantity || 0),
  lowStockThreshold: Number(item.lowStockThreshold || 0),
  updatedAt: item.updatedAt || null,
});

const normalizePurchaseOrderItem = (item = {}) => ({
  id: item.id || item.purchaseOrderItemId || "",
  productVariantId: item.productVariantId || "",
  productName: item.productName || "N/A",
  sku: item.sku || "N/A",
  requestedQuantity: Number(item.requestedQuantity || 0),
  approvedQuantity:
    item.approvedQuantity === null || item.approvedQuantity === undefined
      ? null
      : Number(item.approvedQuantity),
  receivedQuantity:
    item.receivedQuantity === null || item.receivedQuantity === undefined
      ? null
      : Number(item.receivedQuantity),
  unitPrice: Number(item.unitPrice || 0),
  totalPrice: Number(item.totalPrice || 0),
});

const normalizePurchaseOrder = (item = {}) => ({
  id: item.id || "",
  code: item.code || item.id || "",
  franchiseeId: item.franchiseeId || "",
  storeId: item.storeId || "",
  status: normalizePurchaseOrderStatus(item.status),
  totalAmount: Number(item.totalAmount || 0),
  createdAt: item.createdAt || null,
  note: item.note || "",
  adminReviewNote: item.adminReviewNote || "",
  rejectReason: item.rejectReason || "",
  approvedAt: item.approvedAt || null,
  shippedAt: item.shippedAt || null,
  deliveredAt: item.deliveredAt || null,
  items: Array.isArray(item.items) ? item.items.map(normalizePurchaseOrderItem) : [],
});

const normalizeQuarterlyRevenueShare = (payload = {}) => {
  const data = payload?.data || payload;
  const items = pickArray(data);

  return items.map((item, index) => {
    const quarterLabel =
      item.quarter ||
      item.quarterLabel ||
      (item.year && item.quarterNumber
        ? `Q${item.quarterNumber} ${item.year}`
        : `Q${(index % 4) + 1} ${new Date().getFullYear()}`);

    const totalRevenue = Number(item.totalRevenue || item.revenue || 0);
    const negotiatedRate = Number(
      item.negotiatedRate || item.royaltyRate || item.adminRate || 0,
    );
    const adminRevenue =
      Number(item.adminRevenue || item.adminShare || 0) ||
      (totalRevenue * negotiatedRate) / 100;

    return {
      id: item.id || `${item.storeId || item.storeName || "row"}-${quarterLabel}`,
      storeId: item.storeId || "",
      storeName: item.storeName || item.name || item.franchiseeName || "N/A",
      franchiseeName: item.franchiseeName || item.storeName || item.name || "N/A",
      quarter: quarterLabel,
      totalRevenue,
      negotiatedRate,
      adminRevenue,
    };
  });
};

export const getAdminInventory = async (params = {}) => {
  const payload = await request("/api/admin/inventory", params);
  const paged = pickPaged(payload);

  return {
    ...paged,
    items: paged.items.map(normalizeInventoryItem),
  };
};

export const getAdminPurchaseOrders = async (params = {}) => {
  const { searchTerm, status, ...rest } = params || {};
  const query = { ...rest };

  if (status && status !== "All") {
    query.status = status;
  }

  const payload = await request("/api/admin/purchase-orders", query);
  const paged = pickPaged(payload);

  let items = paged.items.map(normalizePurchaseOrder);

  if (searchTerm) {
    const keyword = String(searchTerm).toLowerCase();
    items = items.filter(
      (item) =>
        String(item.code).toLowerCase().includes(keyword) ||
        String(item.id).toLowerCase().includes(keyword) ||
        String(item.storeId).toLowerCase().includes(keyword) ||
        String(item.franchiseeId).toLowerCase().includes(keyword),
    );
  }

  return {
    ...paged,
    items,
    totalCount: searchTerm ? items.length : paged.totalCount,
    totalPages:
      searchTerm && paged.pageSize > 0
        ? Math.max(1, Math.ceil(items.length / paged.pageSize))
        : paged.totalPages,
    hasPrevious: searchTerm ? false : paged.hasPrevious,
    hasNext: searchTerm ? false : paged.hasNext,
  };
};

export const getAdminPurchaseOrderById = async (id) => {
  const payload = await request(`/api/admin/purchase-orders/${id}`);
  return normalizePurchaseOrder(payload?.data || payload);
};

export const approveAdminPurchaseOrder = async (id, purchaseOrder) => {
  const body = {
    items: Array.isArray(purchaseOrder?.items)
      ? purchaseOrder.items.map((item) => ({
          purchaseOrderItemId: item.id,
          approvedQuantity: Number(item.requestedQuantity || 0),
        }))
      : [],
  };

  return request(`/api/admin/purchase-orders/${id}/approve`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
};

export const rejectAdminPurchaseOrder = async (id, rejectReason) => {
  return request(`/api/admin/purchase-orders/${id}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ rejectReason }),
  });
};

export const shipAdminPurchaseOrder = async (id) => {
  return request(`/api/admin/purchase-orders/${id}/ship`, {
    method: "PATCH",
  });
};

export const getAdminQuarterlyRevenueShare = async (params = {}) => {
  const payload = await request("/api/admin/revenue-share/quarterly", params);
  return normalizeQuarterlyRevenueShare(payload);
};


