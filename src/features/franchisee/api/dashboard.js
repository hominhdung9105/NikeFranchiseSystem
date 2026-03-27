import { request } from "@/shared/api/http.js";

export async function getFranchiseeDashboard(params = {}) {
  const json = await request("/api/franchisee/dashboard", {
    months: params.months,
  });

  if (!json?.succeeded) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data != null ? json.data : json;
}
