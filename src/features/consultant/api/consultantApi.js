import { request, uploadFiles } from "@/shared/api/http.js";

const parseAllowedRegions = (value) => {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value !== "string") {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
};

const normalizeFranchisePackage = (item = {}) => ({
  id: item.id,
  name: item.name,
  minArea: Number(item.minArea ?? 0),
  minCapital: Number(item.minCapital ?? 0),
  franchiseFee: Number(item.franchiseFee ?? 0),
  royaltyRate: Number(item.royaltyRate ?? item.proposedRoyaltyRate ?? 0),
  contractDurationMonths: Number(
    item.contractDurationMonths ?? item.durationMonths ?? item.proposedDurationMonths ?? 0
  ),
  allowedRegions: parseAllowedRegions(item.allowedRegions),
});

export async function getConsultantDashboard(params = {}) {
  const searchParams = new URLSearchParams();
  searchParams.set("region", params.region ?? "");
  searchParams.set("status", params.status && params.status !== "All" ? params.status : "");
  searchParams.set("search", params.search?.trim?.() ?? "");
  searchParams.set("page", String(params.page || 1));
  searchParams.set("pageSize", String(params.pageSize || 20));

  const json = await request(`/api/consultant/applications/mine?${searchParams.toString()}`);

  if (json?.succeeded === false) {
    throw new Error(json?.message || "Invalid response");
  }

  const data = json?.data ?? json;
  const sourceWorkload =
    data?.workloadSummary && typeof data.workloadSummary === "object"
      ? data.workloadSummary
      : data?.items && typeof data === "object"
        ? data
        : Array.isArray(data)
          ? { items: data }
          : {};

  const normalizedItems = Array.isArray(sourceWorkload.items)
    ? sourceWorkload.items.map((item) => ({
        applicationId: item.applicationId || item.id,
        code: item.code || item.applicationCode || "-",
        fullName: item.fullName || item.name || "-",
        status: item.status || "-",
        region: item.region || item.preferredRegion || "-",
        assignedAt: item.assignedAt ?? item.createdAt ?? null,
      }))
    : [];

  const normalizedPage = Number(sourceWorkload.page ?? params.page ?? 1);
  const normalizedPageSize = Number(sourceWorkload.pageSize ?? params.pageSize ?? 20);
  const normalizedTotalCount = Number(sourceWorkload.totalCount ?? normalizedItems.length);
  const normalizedTotalPages = Math.max(
    1,
    Number(sourceWorkload.totalPages ?? Math.ceil(normalizedTotalCount / (normalizedPageSize || 1)))
  );

  return {
    totalApplications: Number(data?.totalApplications ?? normalizedTotalCount),
    successfulApplications: Number(
      data?.successfulApplications ??
        normalizedItems.filter((item) => String(item.status).toLowerCase() === "contracted").length
    ),
    pendingAppointments: Number(
      data?.pendingAppointments ??
        normalizedItems.filter((item) =>
          ["assigned", "appointmentscheduled"].includes(String(item.status).toLowerCase())
        ).length
    ),
    workloadSummary: {
      items: normalizedItems,
      totalCount: normalizedTotalCount,
      page: normalizedPage,
      pageSize: normalizedPageSize,
      totalPages: normalizedTotalPages,
      hasPrevious:
        typeof sourceWorkload.hasPrevious === "boolean"
          ? sourceWorkload.hasPrevious
          : normalizedPage > 1,
      hasNext:
        typeof sourceWorkload.hasNext === "boolean"
          ? sourceWorkload.hasNext
          : normalizedPage < normalizedTotalPages,
    },
  };
}

export async function getConsultantApplicationDetail(applicationId) {
  const json = await request(`/api/consultant/applications/${applicationId}`);

  if (json?.succeeded === false) {
    throw new Error(json?.message || "Invalid response");
  }

  const data = json?.data ?? json;

  if (!data || typeof data !== "object") {
    throw new Error(json?.message || "Invalid response");
  }

  const packageSelection =
    data.packageSelection && typeof data.packageSelection === "object" ? data.packageSelection : null;
  const selectedPackage =
    (packageSelection?.package && typeof packageSelection.package === "object"
      ? packageSelection.package
      : null) ||
    (data.selectedPackage && typeof data.selectedPackage === "object" ? data.selectedPackage : null);

  return {
    id: data.id,
    code: data.code,
    fullName: data.fullName,
    email: data.email,
    phoneNumber: data.phoneNumber,
    nationalId: data.nationalId,
    address: data.address,
    businessExperience: data.businessExperience,
    expectedCapital: Number(data.expectedCapital ?? 0),
    preferredRegion: data.preferredRegion,
    status: data.status,
    reviewedBy: data.reviewedBy,
    reviewedAt: data.reviewedAt,
    rejectReason: data.rejectReason,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    packageSelectionId: data.packageSelectionId ?? packageSelection?.id ?? null,
    selectedPackageId:
      data.selectedPackageId ?? data.packageId ?? packageSelection?.packageId ?? selectedPackage?.id ?? null,
    selectedPackageName:
      data.selectedPackageName ?? selectedPackage?.name ?? packageSelection?.packageName ?? "",
    proposedRoyaltyRate: Number(
      data.proposedRoyaltyRate ?? packageSelection?.proposedRoyaltyRate ?? selectedPackage?.royaltyRate ?? 0
    ),
    proposedDurationMonths: Number(
      data.proposedDurationMonths ??
        packageSelection?.proposedDurationMonths ??
        selectedPackage?.contractDurationMonths ??
        selectedPackage?.durationMonths ??
        0
    ),
  };
}

export async function createConsultationLog(applicationId, body = {}) {
  return request(
    { path: `/api/consultant/applications/${applicationId}/consultation-logs`, method: "POST" },
    body
  );
}

export async function submitSiteInspection(applicationId, body = {}) {
  return uploadFiles(
    { path: `/api/consultant/applications/${applicationId}/site-inspection`, method: "POST" },
    body
  );
}

export async function getFranchisePackages() {
  const json = await request("/api/franchise-packages");

  if (json?.succeeded === false) {
    throw new Error(json?.message || "Failed to fetch franchise packages");
  }

  const items = Array.isArray(json)
    ? json
    : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.items)
        ? json.items
        : Array.isArray(json?.data?.items)
          ? json.data.items
          : null;

  if (!Array.isArray(items)) {
    throw new Error(json?.message || "Invalid package response");
  }

  return items.map(normalizeFranchisePackage);
}

export async function submitPackageSelection(applicationId, body = {}) {
  const json = await request(
    { path: `/api/consultant/applications/${applicationId}/package-selection`, method: "POST" },
    body
  );

  if (json?.succeeded === false) {
    throw new Error(json?.message || "Failed to submit package selection");
  }

  return json?.data ?? json;
}

export async function getPoolApplications(params = {}) {
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page || 1));
  searchParams.set("pageSize", String(params.pageSize || 20));
  searchParams.set("region", params.region ?? "");
  if (params.status && params.status !== "All") searchParams.set("status", params.status);
  if (params.search && params.search.trim()) searchParams.set("search", params.search.trim());

  const json = await request(`/api/consultant/applications/pool?${searchParams.toString()}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function assignPoolApplication(applicationId) {
  return request({ path: `/api/consultant/applications/${applicationId}/assign`, method: "PATCH" });
}
