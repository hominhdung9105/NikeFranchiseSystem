import { request } from "@/shared/api/http.js";

const unwrapPayload = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Inspector request failed.");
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

const normalizeAssignedStore = (item = {}) => ({
  id: item.storeId || item.id || "",
  storeId: item.storeId || item.id || "",
  name: item.storeName || item.name || "",
  storeName: item.storeName || item.name || "",
  status: item.status || "",
  region: item.region || "",
  createdAt: item.createdAt || null,
  progressUpdates: Number(item.progressUpdates || 0),
});

const normalizeProgress = (item = {}) => ({
  id: item.id || "",
  storeId: item.storeId || "",
  stageName: item.stageName || "",
  description: item.description || "",
  imageUrl: item.imageUrl || "",
  inspectorId: item.inspectorId || "",
  createdAt: item.createdAt || null,
});

const buildProgressPayload = (body = {}, { includeStoreId = false } = {}) => {
  const payload = {
    stageName: String(body.stageName || "").trim(),
    description: String(body.description || "").trim(),
    advanceStoreStage: Boolean(body.advanceStoreStage),
  };

  const imageUrl = String(body.imageUrl || "").trim();
  if (imageUrl) {
    payload.imageUrl = imageUrl;
  }

  if (includeStoreId) {
    payload.storeId = body.storeId;
  }

  return payload;
};

export const getInspectorDashboard = async () => {
  const payload = await request("/api/inspector/dashboard");
  const data = unwrapPayload(payload) || {};

  return {
    totalAssignedStores: Number(data.totalAssignedStores || 0),
    storesInConstruction: Number(data.storesInConstruction || 0),
    storesAwaitingInspection: Number(data.storesAwaitingInspection || 0),
    operationalStores: Number(data.operationalStores || 0),
    totalProgressUpdates: Number(data.totalProgressUpdates || 0),
    assignedStores: toArray(data.assignedStores).map(normalizeAssignedStore),
  };
};

export const getInspectorStores = async () => {
  const dashboard = await getInspectorDashboard();
  return dashboard.assignedStores;
};

export const getConstructionProgressByStore = async (storeId) => {
  const payload = await request(`/api/inspector/construction-progress/by-store/${storeId}`);
  return toArray(unwrapPayload(payload)).map(normalizeProgress);
};

export const createConstructionProgress = async (body = {}) => {
  const payload = await request(
    { path: "/api/inspector/construction-progress", method: "POST" },
    buildProgressPayload(body, { includeStoreId: true })
  );
  return normalizeProgress(unwrapPayload(payload));
};

export const updateConstructionProgress = async (progressId, body = {}) => {
  const payload = await request(
    { path: `/api/inspector/construction-progress/${progressId}`, method: "PUT" },
    buildProgressPayload(body)
  );
  return normalizeProgress(unwrapPayload(payload));
};

export const deleteConstructionProgress = async (progressId) => {
  const payload = await request({ path: `/api/inspector/construction-progress/${progressId}`, method: "DELETE" });
  return Boolean(unwrapPayload(payload));
};
