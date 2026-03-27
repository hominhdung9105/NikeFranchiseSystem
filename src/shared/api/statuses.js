import { request } from "@/shared/api/http.js";

const unwrapStatusPayload = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Failed to load statuses.");
  }

  return payload?.data ?? payload;
};

const normalizeStatusOption = (item = {}) => {
  const rawName = item?.name ?? item?.value ?? item?.status ?? item?.label ?? item?.id;
  const value = rawName === null || rawName === undefined ? "" : String(rawName);
  const labelSource = item?.displayName ?? item?.label ?? item?.name ?? rawName;
  const label = labelSource === null || labelSource === undefined ? value : String(labelSource);
  const numericId =
    item?.value !== null && item?.value !== undefined && Number.isFinite(Number(item.value))
      ? Number(item.value)
      : item?.id !== null && item?.id !== undefined && Number.isFinite(Number(item.id))
        ? Number(item.id)
        : null;

  return {
    id: numericId,
    value,
    name: value,
    label,
    displayName: label,
  };
};

const toStatusOptions = (payload, key) => {
  const data = unwrapStatusPayload(payload);
  const list = Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : [];
  return list.map(normalizeStatusOption);
};

export const getApplicationStatuses = async () => {
  const payload = await request("/api/franchise/statuses/applications");
  return toStatusOptions(payload, "applicationStatuses");
};

export const getInspectionStatuses = async () => {
  const payload = await request("/api/franchise/statuses/inspections");
  return toStatusOptions(payload, "inspectionStatuses");
};

export const getFranchiseeStatuses = async () => {
  const payload = await request("/api/franchise/statuses/franchisees");
  return toStatusOptions(payload, "franchiseeStatuses");
};

export const getContractStatuses = async () => {
  const payload = await request("/api/franchise/statuses/contracts");
  return toStatusOptions(payload, "contractStatuses");
};

export const getStoreStatuses = async () => {
  const payload = await request("/api/inventory/statuses/stores");
  return toStatusOptions(payload, "storeStatuses");
};

export const getPurchaseOrderStatuses = async () => {
  const payload = await request("/api/purchase-orders/statuses");
  return toStatusOptions(payload, "purchaseOrderStatuses");
};

export const getFranchiseStatusCatalog = async () => {
  const payload = await request("/api/franchise/statuses");
  const data = unwrapStatusPayload(payload);

  return {
    applicationStatuses: toStatusOptions(data, "applicationStatuses"),
    inspectionStatuses: toStatusOptions(data, "inspectionStatuses"),
    franchiseeStatuses: toStatusOptions(data, "franchiseeStatuses"),
    contractStatuses: toStatusOptions(data, "contractStatuses"),
  };
};

export const getInventoryStatusCatalog = async () => {
  const payload = await request("/api/inventory/statuses");
  const data = unwrapStatusPayload(payload);

  return {
    storeStatuses: toStatusOptions(data, "storeStatuses"),
  };
};
