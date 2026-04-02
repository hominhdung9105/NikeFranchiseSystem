import { request } from "@/shared/api/http.js";

const unwrapResponse = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "POS request failed.");
  }

  return payload?.data ?? payload;
};

const toPaged = (payload, fallbackPage = 1, fallbackPageSize = 10) => {
  const data = unwrapResponse(payload);
  const items = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.results)
        ? data.results
        : [];

  return {
    items,
    totalCount: Number(data?.totalCount ?? items.length),
    page: Number(data?.page ?? fallbackPage),
    pageSize: Number(data?.pageSize ?? fallbackPageSize),
  };
};

const PAYMENT_STATUS_MAP = {
  0: "Pending",
  1: "Paid",
  2: "Failed",
};

const PAYMENT_METHOD_MAP = {
  1: "Cash",
  2: "CreditCard",
  3: "BankTransfer",
  4: "VnPay",
};

const normalizePosProduct = (item = {}) => ({
  variantId: item.variantId || item.productVariantId || item.id || "",
  productId: item.productId || "",
  productName: item.productName || item.name || "Unnamed product",
  image: item.image || item.thumbnail || "",
  color: item.color || "",
  colorCode: item.colorCode || "",
  size: item.size || "",
  sku: item.sku || "",
  price: Number(item.price || item.currentPrice || 0),
  quantity: Number(item.quantity || 0),
  lowStockThreshold: Number(item.lowStockThreshold || 0),
  updatedAt: item.updatedAt || null,
});

const normalizeOrderSummary = (item = {}) => ({
  orderId: item.orderId || item.id || "",
  orderCode: item.orderCode || item.code || "",
  status: item.status || "Unknown",
  paymentStatus: item.paymentStatus || "Unknown",
  paymentMethod: item.paymentMethod || "Unknown",
  totalAmount: Number(item.totalAmount || 0),
  totalItems: Number(item.totalItems || item.itemCount || 0),
  createdAt: item.createdAt || null,
});

const normalizeOrderDetail = (item = {}) => ({
  id: item.id || item.orderId || "",
  orderCode: item.orderCode || item.code || "",
  storeId: item.storeId || "",
  franchiseeId: item.franchiseeId || "",
  orderType: item.orderType || "",
  status: item.status || "Unknown",
  paymentMethod: item.paymentMethod || "Unknown",
  paymentStatus: item.paymentStatus || "Unknown",
  subTotal: Number(item.subTotal || 0),
  discountAmount: Number(item.discountAmount || 0),
  totalAmount: Number(item.totalAmount || 0),
  royaltyFee: Number(item.royaltyFee || 0),
  netRevenue: Number(item.netRevenue || 0),
  note: item.note || "",
  createdAt: item.createdAt || null,
  items: Array.isArray(item.items)
    ? item.items.map((orderItem) => ({
        id: orderItem.id || `${orderItem.productVariantId || "item"}`,
        productVariantId: orderItem.productVariantId || "",
        productName: orderItem.productName || "Unnamed product",
        sku: orderItem.sku || orderItem.SKU || "",
        color: orderItem.color || "",
        size: orderItem.size || "",
        unitPrice: Number(orderItem.unitPrice || 0),
        quantity: Number(orderItem.quantity || 0),
        subTotal: Number(orderItem.subTotal || 0),
      }))
    : [],
});

const normalizePayment = (item = {}) => ({
  id: item.id || "",
  orderId: item.orderId || "",
  orderCode: item.orderCode || "",
  storeId: item.storeId || "",
  method: typeof item.method === "number" ? PAYMENT_METHOD_MAP[item.method] || String(item.method) : item.method || "Unknown",
  amount: Number(item.amount || 0),
  transactionCode: item.transactionCode || "",
  status: typeof item.status === "number" ? PAYMENT_STATUS_MAP[item.status] || String(item.status) : item.status || "Unknown",
  paidAt: item.paidAt || null,
  createdAt: item.createdAt || null,
});

export const posPaymentMethods = {
  cash: 1,
  vnpay: 4,
};

export const getPosProducts = async ({ keyword = "", page = 1, pageSize = 24 } = {}) => {
  const payload = await request("/api/pos/products/search", { keyword, page, pageSize });
  const paged = toPaged(payload, page, pageSize);

  return {
    ...paged,
    items: paged.items.map(normalizePosProduct),
  };
};

export const getPosProductDetail = async (variantId) => {
  const payload = await request(`/api/pos/products/${variantId}`);
  return normalizePosProduct(unwrapResponse(payload));
};

export const createPosOrder = async ({ items = [], paymentMethod }) => {
  const payload = await request({ path: "/api/pos/orders", method: "POST" }, {
    paymentMethod,
    items,
  });

  const data = unwrapResponse(payload);
  return {
    orderId: data?.orderId || "",
    orderCode: data?.orderCode || "",
    totalAmount: Number(data?.totalAmount || 0),
    royaltyFee: Number(data?.royaltyFee || 0),
    netRevenue: Number(data?.netRevenue || 0),
    awaitingVnPayPayment: Boolean(data?.awaitingVnPayPayment),
  };
};

export const initPosVnpay = async (orderId, returnUrl) => {
  const payload = await request({ path: `/api/pos/orders/${orderId}/payments/vnpay`, method: "POST" }, { returnUrl });
  const data = unwrapResponse(payload);

  return {
    paymentId: data?.paymentId || "",
    paymentUrl: data?.paymentUrl || "",
    transactionCode: data?.transactionCode || "",
  };
};

export const getPosOrders = async ({ query = "", status = "", paymentStatus = "", from, to, page = 1, pageSize = 10 } = {}) => {
  const payload = await request("/api/pos/orders", {
    query,
    status,
    paymentStatus,
    from,
    to,
    page,
    pageSize,
  });
  const paged = toPaged(payload, page, pageSize);

  return {
    ...paged,
    items: paged.items.map(normalizeOrderSummary),
  };
};

export const getPosOrderById = async (orderId) => {
  const payload = await request(`/api/pos/orders/${orderId}`);
  return normalizeOrderDetail(unwrapResponse(payload));
};

export const getPosOrderByCode = async (code) => {
  const payload = await request(`/api/pos/orders/by-code/${encodeURIComponent(code)}`);
  return normalizeOrderDetail(unwrapResponse(payload));
};

export const getPosOrderPayment = async (orderId) => {
  const payload = await request(`/api/pos/orders/${orderId}/payment`);
  return normalizePayment(unwrapResponse(payload));
};
