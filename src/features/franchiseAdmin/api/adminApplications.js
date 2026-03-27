import { request } from "@/shared/api/http.js";
import {
  getApplicationStatuses as getSharedApplicationStatuses,
  getFranchiseeStatuses as getSharedFranchiseeStatuses,
  getInspectionStatuses as getSharedInspectionStatuses,
} from "@/shared/api/statuses.js";

export async function getApplicationStatuses() {
  return getSharedApplicationStatuses();
}

export async function getInspectionStatuses() {
  return getSharedInspectionStatuses();
}

export async function getFranchiseeStatuses() {
  return getSharedFranchiseeStatuses();
}

export async function getAdminSiteInspections(params = {}) {
  const { page = 1, pageSize = 20, status, region, search } = params;
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(page));
  searchParams.set("pageSize", String(pageSize));
  if (status && status !== "All") searchParams.set("status", status);
  if (region && region !== "All") searchParams.set("region", region);
  if (search && search.trim()) searchParams.set("search", search.trim());

  const json = await request(`/api/admin/site-inspections?${searchParams.toString()}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function getAdminSiteInspectionDetail(inspectionId) {
  const json = await request(`/api/admin/site-inspections/${inspectionId}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function approveAdminSiteInspection(inspectionId, body = {}) {
  return request({ path: `/api/admin/site-inspections/${inspectionId}/approve`, method: "PATCH" }, body);
}

export async function rejectAdminSiteInspection(inspectionId, body = {}) {
  return request({ path: `/api/admin/site-inspections/${inspectionId}/reject`, method: "PATCH" }, body);
}

export async function getAdminApplications(params = {}) {
  const { page = 1, pageSize = 20, status, preferredRegion, search } = params;
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(page));
  searchParams.set("pageSize", String(pageSize));
  if (status && status !== "All") searchParams.set("status", status);
  if (preferredRegion && preferredRegion !== "All") searchParams.set("preferredRegion", preferredRegion);
  if (search && search.trim()) searchParams.set("search", search.trim());

  const json = await request(`/api/admin/franchise/applications?${searchParams.toString()}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function getAdminApplicationDetail(applicationId) {
  const json = await request(`/api/admin/franchise/applications/${applicationId}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function approveAdminApplication(applicationId) {
  return request({ path: `/api/admin/franchise/applications/${applicationId}/approve`, method: "PATCH" });
}

export async function rejectAdminApplication(applicationId, body = {}) {
  return request({ path: `/api/admin/franchise/applications/${applicationId}/reject`, method: "PATCH" }, body);
}

export async function getAdminFranchisees(params = {}) {
  const { page = 1, pageSize = 20, status, search } = params;
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(page));
  searchParams.set("pageSize", String(pageSize));
  if (status && status !== "All") searchParams.set("status", status);
  if (search && search.trim()) searchParams.set("search", search.trim());

  const json = await request(`/api/admin/franchisees?${searchParams.toString()}`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function createAdminFranchiseContract(body = {}) {
  const json = await request({ path: "/api/admin/franchise/contracts", method: "POST" }, body);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}
