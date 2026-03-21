import { API_BASE_URL as SHARED_API_BASE_URL } from "@/shared/api/http.js";

export const API_BASE_URL = SHARED_API_BASE_URL;

export const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
};

const _TOKEN_KEYS = ["accessToken", "token", "authToken"];

const _readStoredToken = () => {
  if (typeof window === "undefined") return "";
  for (const storage of [window.localStorage, window.sessionStorage]) {
    for (const key of _TOKEN_KEYS) {
      const val = storage.getItem(key);
      if (val) return val;
    }
  }
  return "";
};

export const getAuthHeaders = () => {
  const token = _readStoredToken();
  return {
    ...DEFAULT_HEADERS,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};
