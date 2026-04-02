import { getAuthIdentity, request, uploadFiles } from "@/shared/api/http.js";

export async function getGuestContract(contractId, token) {
  const payload = await request(`/api/guest/contracts/${contractId}`, { token }, { skipAuth: true });

  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid guest contract response");
  }

  return payload?.data ?? payload;
}

const normalizeUploadResponse = (payload) => {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "Submission failed");
  }

  return payload?.data ?? payload;
};

export async function requestGuestContractSigningOtp(contractId, token) {
  const payload = await request(
    `/api/guest/contracts/${contractId}/signing-otp?token=${encodeURIComponent(token || "")}`,
    {
      method: "POST",
    },
    { skipAuth: true },
  );

  return normalizeUploadResponse(payload);
}

export async function verifyGuestContractSigningOtp(contractId, token, otpCode) {
  const payload = await request(
    `/api/guest/contracts/${contractId}/signing-otp/verify?token=${encodeURIComponent(token || "")}`,
    {
      method: "POST",
      body: JSON.stringify({ otpCode }),
    },
    { skipAuth: true },
  );

  const data = normalizeUploadResponse(payload);

  if (typeof data === "string") {
    return data;
  }

  if (typeof data?.verificationToken === "string") {
    return data.verificationToken;
  }

  throw new Error("Invalid OTP verification response");
}

export async function submitGuestSignedContract(contractId, token, verificationToken, file) {
  const formData = new FormData();
  formData.append("file", file);

  const query = new URLSearchParams({
    token,
    verificationToken,
  });

  const payload = await uploadFiles(
    {
      path: `/api/guest/contracts/${contractId}/signed-pdf?${query.toString()}`,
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
      recipientEmailMasked: contract.recipientEmailMasked || "",
    };
  }

  const fileUrl = await getAuthenticatedContractFileUrl(contractId);
  return {
    id: contractId,
    code: contractId,
    status: "",
    fileUrl,
    signingTokenExpiresAt: null,
    recipientEmailMasked: "",
  };
}

export async function submitSignedContract(contractId, file, token, verificationToken = "") {
  if (token && !getAuthIdentity()?.user) {
    return submitGuestSignedContract(contractId, token, verificationToken, file);
  }

  return submitAuthenticatedSignedContract(contractId, file, token);
}
