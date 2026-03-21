import { request } from "@/shared/api/http.js";

export async function getFranchiseeDashboard() {
  const json = await request("/api/franchisee/dashboard");

  if (!json?.succeeded) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data != null ? json.data : json;
}
