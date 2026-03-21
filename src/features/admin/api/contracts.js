import { request } from "@/shared/api/http.js";

export async function createContract(packageSelectionId, payload) {
  const json = await request(
    { path: "/api/admin/franchise/contracts", method: "POST" },
    {
      packageSelectionId,
      startDate: payload.startDate,
      endDate: payload.endDate,
      region: payload.region ?? "",
      contractFileUrl: payload.contractFileUrl ?? "",
    }
  );

  if (!json?.succeeded) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data != null ? json.data : json;
}

export async function sendContract(contractId) {
  const json = await request({
    path: `/api/admin/franchise/contracts/${contractId}/send`,
    method: "PATCH",
  });

  if (!json?.succeeded) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data != null ? json.data : json;
}
