import { request, uploadFiles } from "@/shared/api/http.js";

export async function getContractFileUrl(contractId) {
  const json = await request(`/api/franchisee/contracts/${contractId}/file-url`);

  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}

export async function submitSignedContract(contractId, file) {
  const formData = new FormData();
  formData.append("ContractId", contractId);
  formData.append("file", file);

  const json = await uploadFiles({ path: "/api/files/contracts/signed-pdf", method: "POST" }, formData);

  if (json?.succeeded === false) {
    throw new Error(json?.message || "Submission failed");
  }
  return json;
}
