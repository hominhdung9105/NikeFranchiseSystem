import { request } from "@/shared/api/http.js";

const unwrapShiftPayload = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Shift request failed.");
  }

  return payload?.data ?? payload;
};

const toArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeShift = (item = {}) => ({
  id: item.id || "",
  storeId: item.storeId || "",
  staffUserId: item.staffUserId || item.userId || "",
  staffName: item.staffName || item.username || item.fullName || item.email || "",
  startAt: item.startAt || null,
  endAt: item.endAt || null,
  note: item.note || "",
  createdBy: item.createdBy || "",
  createdAt: item.createdAt || null,
  updatedBy: item.updatedBy || "",
  updatedAt: item.updatedAt || null,
});

export const getManagerShifts = async ({ from, to } = {}) => {
  const payload = await request("/api/manager/shifts", { from, to });
  return toArray(unwrapShiftPayload(payload)).map(normalizeShift);
};

export const createManagerShift = async (body = {}) => {
  const payload = await request({ path: "/api/manager/shifts", method: "POST" }, body);
  return normalizeShift(unwrapShiftPayload(payload));
};

export const updateManagerShift = async (shiftId, body = {}) => {
  const payload = await request({ path: `/api/manager/shifts/${shiftId}`, method: "PUT" }, body);
  return normalizeShift(unwrapShiftPayload(payload));
};

export const deleteManagerShift = async (shiftId) => {
  const payload = await request({ path: `/api/manager/shifts/${shiftId}`, method: "DELETE" });
  return unwrapShiftPayload(payload);
};

export const getStaffShifts = async ({ from, to } = {}) => {
  const payload = await request("/api/staff/shifts", { from, to });
  return toArray(unwrapShiftPayload(payload)).map(normalizeShift);
};
