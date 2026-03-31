import { getAuthIdentity, request, uploadFiles } from "@/shared/api/http.js";

export async function getGuestContract(contractId, token) {
  const payload = await request(`/api/guest/contracts/${contractId}`, { token }, { skipAuth: true });

  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid guest contract response");
  }

  return payload;
}

const normalizeUploadResponse = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Submission failed");
  }

  return payload?.data ?? payload;
};

export async function submitGuestSignedContract(contractId, token, file) {
  const formData = new FormData();
  formData.append("file", file);

  const payload = await uploadFiles(
    {
      path: `/api/guest/contracts/${contractId}/signed-pdf?token=${encodeURIComponent(token)}`,
      method: "POST",
    },
    formData,
    { skipAuth: true },
  );

  return normalizeUploadResponse(payload);
}

export async function getAuthenticatedContractFileUrl(contractId) {
  const payload = await request(`/api/franchisee/contracts/${contractId}/signed-file-url`);

  if (typeof payload === "string") {
    return payload;
  }

  if (typeof payload?.data === "string") {
    return payload.data;
  }

  if (typeof payload?.url === "string") {
    return payload.url;
  }

  if (typeof payload?.data?.url === "string") {
    return payload.data.url;
  }

  throw new Error(payload?.message || "Invalid contract file URL response");
}

export async function submitAuthenticatedSignedContract(contractId, file, token = "") {
  const formData = new FormData();
  formData.append("file", file);
  const tokenQuery = token ? `?token=${encodeURIComponent(token)}` : "";

  const payload = await uploadFiles(
    {
      path: `/api/guest/contracts/${contractId}/signed-pdf${tokenQuery}`,
      method: "POST",
    },
    formData,
  );

  return normalizeUploadResponse(payload);
}

export async function getContractFileUrl(contractId, token) {
  if (token) {
    const contract = await getGuestContract(contractId, token);
    return {
      id: contract.id || contractId,
      code: contract.code || contract.contractCode || contractId,
      status: contract.status || "",
      fileUrl: contract.contractFileUrl || contract.fileUrl || "",
      signingTokenExpiresAt: contract.signingTokenExpiresAt || null,
    };
  }

  const fileUrl = await getAuthenticatedContractFileUrl(contractId);
  return {
    id: contractId,
    code: contractId,
    status: "",
    fileUrl,
    signingTokenExpiresAt: null,
  };
}

export async function submitSignedContract(contractId, file, token) {
  if (token && !getAuthIdentity()?.user) {
    return submitGuestSignedContract(contractId, token, file);
  }

  return submitAuthenticatedSignedContract(contractId, file, token);
}

