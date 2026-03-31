import { request } from "@/shared/api/http.js";

export async function createContract(payload) {
  const json = await request(
    { path: "/api/admin/franchise/contracts", method: "POST" },
    {
      franchiseeId: payload.franchiseeId,
      applicationId: payload.applicationId,
      startDate: payload.startDate,
      region: payload.region ?? "",
    }
  );

  if (!json?.succeeded) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data != null ? json.data : json;
}
