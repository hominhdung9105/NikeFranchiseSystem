import { request } from "@/shared/api/http";

const pickArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

const pickPaged = (payload = {}, fallbackPage = 1, fallbackPageSize = 20) => {
  const data = payload?.data || payload;
  const items = pickArray(data);
  const totalCount = Number(data?.totalCount ?? data?.total ?? items.length ?? 0);
  const page = Number(data?.page ?? fallbackPage);
  const pageSize = Number(data?.pageSize ?? fallbackPageSize);
  const totalPages = Number(
    data?.totalPages ?? (pageSize > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1)
  );

  return {
    items,
    page,
    pageSize,
    totalCount,
    totalPages,
    hasPrevious: Boolean(data?.hasPrevious ?? page > 1),
    hasNext: Boolean(data?.hasNext ?? page < totalPages),
  };
};

const normalizeContract = (item = {}) => ({
  id: item.id || "",
  code: item.code || item.contractCode || "",
  franchiseeId: item.franchiseeId || "",
  franchiseeName: item.franchiseeName || item.fullName || "N/A",
  franchiseeEmail: item.franchiseeEmail || item.email || "N/A",
  packageName: item.packageName || "N/A",
  royaltyRate:
    item.royaltyRate === null || item.royaltyRate === undefined ? null : Number(item.royaltyRate),
  durationMonths:
    item.durationMonths === null || item.durationMonths === undefined ? null : Number(item.durationMonths),
  startDate: item.startDate || null,
  endDate: item.endDate || null,
  region: item.region || "-",
  status: item.status || "Unknown",
  contractFileUrl: item.contractFileUrl || "",
  signedContractFileUrl: item.signedContractFileUrl || "",
  rejectReason: item.rejectReason || "",
  franchiseeSignedAt: item.franchiseeSignedAt || null,
  adminSignedAt: item.adminSignedAt || null,
  createdAt: item.createdAt || null,
  updatedAt: item.updatedAt || null,
});

export const getAdminContracts = async (params = {}) => {
  const { page = 1, pageSize = 20, status = "All", searchTerm = "" } = params;
  const query = { page, pageSize };

  if (status && status !== "All") {
    query.status = status;
  }

  if (searchTerm && searchTerm.trim()) {
    query.search = searchTerm.trim();
  }

  const payload = await request("/api/admin/franchise/contracts", query);
  const paged = pickPaged(payload, page, pageSize);
  const items = paged.items.map(normalizeContract);

  return {
    ...paged,
    items,
  };
};

export const getAdminContractById = async (contractId) => {
  const payload = await request(`/api/admin/franchise/contracts/${contractId}`);
  return normalizeContract(payload?.data || payload);
};

export const terminateAdminContract = async (contractId) => {
  const payload = await request(`/api/admin/franchise/contracts/${contractId}/terminate`, {
    method: "PATCH",
  });

  return payload?.data ?? payload;
};
