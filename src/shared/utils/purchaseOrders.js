export const PURCHASE_ORDER_STATUS_MAP = {
  1: "Draft",
  2: "Submitted",
  3: "Approved",
  4: "Shipped",
  5: "Delivered",
  6: "Rejected",
  7: "PendingFranchiseeApproval",
  8: "CancelledByFranchisee",
  9: "AwaitingPayment",
  10: "Paid",
};

export const normalizePurchaseOrderStatus = (status) => {
  if (typeof status === "number") {
    return PURCHASE_ORDER_STATUS_MAP[status] || String(status);
  }

  return String(status || "Unknown");
};

export const normalizePurchaseOrderStatusKey = (status = "") =>
  String(status || "").replace(/[\s_-]+/g, "").toLowerCase();

export const isPendingFranchiseeApprovalPurchaseOrderStatus = (status) =>
  normalizePurchaseOrderStatusKey(status) === "pendingfranchiseeapproval";

export const isSubmittedPurchaseOrderStatus = (status) =>
  normalizePurchaseOrderStatusKey(status) === "submitted";

export const isShippedPurchaseOrderStatus = (status) =>
  normalizePurchaseOrderStatusKey(status) === "shipped";

export const isClosedPurchaseOrderStatus = (status) =>
  ["approved", "delivered", "rejected", "cancelledbyfranchisee", "paid"].includes(
    normalizePurchaseOrderStatusKey(status)
  );

export const resolvePurchaseOrderSourceType = (order = {}) => {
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

  return isPendingFranchiseeApprovalPurchaseOrderStatus(order.status) ? "Manager" : "Franchisee";
};

export const isManagerCreatedPurchaseOrder = (order) =>
  Boolean(order?.isManagerCreated) ||
  normalizePurchaseOrderStatusKey(order?.sourceType) === "manager" ||
  isPendingFranchiseeApprovalPurchaseOrderStatus(order?.status);

export const canEditFranchiseePurchaseOrder = (order) => {
  if (
    !order ||
    order.isEditable === false ||
    isClosedPurchaseOrderStatus(order.status) ||
    isShippedPurchaseOrderStatus(order.status)
  ) {
    return false;
  }

  if (isManagerCreatedPurchaseOrder(order)) {
    return (
      isPendingFranchiseeApprovalPurchaseOrderStatus(order.status) ||
      isSubmittedPurchaseOrderStatus(order.status)
    );
  }

  return isSubmittedPurchaseOrderStatus(order.status);
};

export const canCancelFranchiseePurchaseOrder = (order) =>
  Boolean(order) &&
  !isManagerCreatedPurchaseOrder(order) &&
  order.isEditable !== false &&
  isSubmittedPurchaseOrderStatus(order.status);

export const getPurchaseOrderStatusTone = (status = "") => {
  const normalized = normalizePurchaseOrderStatusKey(status);

  if (normalized === "approved" || normalized === "delivered" || normalized === "paid") {
    return "success";
  }

  if (normalized === "shipped") {
    return "info";
  }

  if (normalized === "rejected" || normalized === "cancelledbyfranchisee") {
    return "danger";
  }

  return "warning";
};

export const getPurchaseOrderStatusClassName = (status = "", baseClass) =>
  `${baseClass} ${baseClass}--${getPurchaseOrderStatusTone(status)}`;
