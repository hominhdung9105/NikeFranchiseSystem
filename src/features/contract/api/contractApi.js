import { API_BASE_URL, DEFAULT_HEADERS } from "@/shared/constants/api.js";

export async function getContractFileUrl(contractId) {
  const url = `${API_BASE_URL}/api/franchisee/contracts/${contractId}/file-url`;
  const response = await fetch(url, {
    method: "GET",
    headers: DEFAULT_HEADERS,
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json?.message || "Failed to fetch contract file URL");
  }
  if (!json?.succeeded || !json?.data) {
    throw new Error(json?.message || "Invalid response");
  }
  return json.data;
}
