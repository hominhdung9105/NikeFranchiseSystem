import { request } from "@/shared/api/http.js";

const unwrapResponse = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Unable to load staff directory.");
  }

  return payload?.data ?? payload;
};

const toPaged = (payload, fallbackPage = 1, fallbackPageSize = 50) => {
  if (Array.isArray(payload)) {
    return {
      items: payload,
      totalCount: payload.length,
      page: fallbackPage,
      pageSize: fallbackPageSize,
    };
  }

  const items = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload?.results)
      ? payload.results
      : Array.isArray(payload?.data?.items)
        ? payload.data.items
        : [];

  return {
    items,
    totalCount: Number(payload?.totalCount ?? payload?.data?.totalCount ?? items.length),
    page: Number(payload?.page ?? payload?.data?.page ?? fallbackPage),
    pageSize: Number(payload?.pageSize ?? payload?.data?.pageSize ?? fallbackPageSize),
  };
};

const normalizeStaff = (item = {}) => ({
  userId: item.userId || item.id || item.accountId || "",
  username: item.username || "",
  fullName: item.fullName || item.name || item.username || item.email || "Unnamed staff",
  email: item.email || "",
  status: item.status || "Unknown",
  storeId: item.storeId || "",
  position: item.position || "",
  roles: Array.isArray(item.roles) ? item.roles : item.role ? [item.role] : [],
  createdAt: item.createdAt || null,
});

const fetchStaffDirectory = async (path, query) => {
  const payload = await request(path, query);
  const data = unwrapResponse(payload);
  const paged = toPaged(data, query.page, query.pageSize);

  return {
    ...paged,
    items: paged.items.map(normalizeStaff),
  };
};

export const getManagerStaffDirectory = async ({ role, page = 1, pageSize = 100 } = {}) => {
  const query = { role, page, pageSize };

  try {
    return await fetchStaffDirectory("/api/manager/staff", query);
  } catch (error) {
    if (error?.status !== 404) throw error;
    return fetchStaffDirectory("/api/manager/staff/", query);
  }
};
