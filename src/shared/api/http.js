const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');

const AUTH_TOKEN_KEYS = ['accessToken', 'token', 'authToken'];
const AUTH_STORAGE_KEYS = [...AUTH_TOKEN_KEYS, 'refreshToken', 'user'];

const parseStoredUser = (value) => {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const decodeJwtPayload = (token) => {
  if (!token || typeof window === 'undefined') return null;

  const parts = token.split('.');
  if (parts.length < 2) return null;

  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const decoded = window.atob(padded);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
};

const normalizeAuthUser = (authData = {}, fallbackUsername = '') => {
  const baseUser = typeof authData.user === 'object' && authData.user !== null ? authData.user : {};
  const normalizedUser = {
    ...baseUser,
  };

  normalizedUser.username =
    normalizedUser.username || authData.username || authData.userName || fallbackUsername || '';
  normalizedUser.fullName =
    normalizedUser.fullName || normalizedUser.name || authData.fullName || authData.name || '';
  normalizedUser.email = normalizedUser.email || authData.email || '';
  normalizedUser.role = normalizedUser.role || authData.role || '';

  return Object.values(normalizedUser).some(Boolean) ? normalizedUser : null;
};

const getStoredUser = () => {
  if (typeof window === 'undefined') return null;

  return parseStoredUser(window.localStorage.getItem('user')) || parseStoredUser(window.sessionStorage.getItem('user'));
};

const getAuthToken = () => {
  if (typeof window === 'undefined') return '';

  const storages = [window.localStorage, window.sessionStorage];

  for (const storage of storages) {
    for (const key of AUTH_TOKEN_KEYS) {
      const value = storage.getItem(key);
      if (value) {
        return value;
      }
    }
  }

  return '';
};

export const persistAuthSession = (authData = {}, fallbackUsername = '') => {
  if (typeof window === 'undefined') return;

  const sessionData =
    authData && typeof authData.data === 'object' && authData.data !== null ? authData.data : authData;

  if (sessionData.token) {
    window.localStorage.setItem('token', sessionData.token);
  }

  if (sessionData.accessToken) {
    window.localStorage.setItem('accessToken', sessionData.accessToken);
  }

  if (sessionData.refreshToken) {
    window.localStorage.setItem('refreshToken', sessionData.refreshToken);
  }

  const normalizedUser = normalizeAuthUser(sessionData, fallbackUsername);

  if (normalizedUser) {
    window.localStorage.setItem('user', JSON.stringify(normalizedUser));
  }
};

export const getAuthIdentity = () => {
  const storedUser = getStoredUser();

  if (storedUser) {
    const displayName =
      storedUser.username ||
      storedUser.fullName ||
      storedUser.name ||
      storedUser.displayName ||
      storedUser.email ||
      '';

    return {
      displayName,
      role: storedUser.role || '',
      user: storedUser,
    };
  }

  const payload = decodeJwtPayload(getAuthToken());

  if (!payload) {
    return {
      displayName: '',
      role: '',
      user: null,
    };
  }

  return {
    displayName:
      payload.preferred_username ||
      payload.unique_name ||
      payload.username ||
      payload.name ||
      payload.email ||
      payload.sub ||
      '',
    role: payload.role || payload.roles || '',
    user: payload,
  };
};

export const clearAuthSession = () => {
  if (typeof window === 'undefined') return;

  [window.localStorage, window.sessionStorage].forEach((storage) => {
    AUTH_STORAGE_KEYS.forEach((key) => storage.removeItem(key));
  });
};

const buildUrl = (path) => {
  if (!path) return API_BASE_URL;
  if (path.startsWith('http')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const applyPathParams = (url, params = {}) => {
  let resolvedUrl = url;

  Object.entries(params || {}).forEach(([key, value]) => {
    resolvedUrl = resolvedUrl.replace(new RegExp(`:${key}\\b`, 'g'), encodeURIComponent(value));
  });

  return resolvedUrl;
};

const appendQueryString = (url, query = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          searchParams.append(key, String(item));
        }
      });
      return;
    }

    searchParams.append(key, String(value));
  });

  const qs = searchParams.toString();
  if (!qs) return url;

  return `${url}${url.includes('?') ? '&' : '?'}${qs}`;
};

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data?.message) ||
      (typeof data === 'object' && data?.error) ||
      `Request failed (${response.status})`;

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const httpRequest = async (path, options = {}) => {
  return request(path, options);
};

export const request = async (endpoint, data = {}, extraHeaders = {}) => {
  let method = 'GET';
  let customHeaders = {};
  let targetPath = '';

  if (typeof extraHeaders === 'string') {
    method = extraHeaders;
  } else {
    customHeaders = extraHeaders || {};
  }

  if (typeof endpoint === 'string') {
    targetPath = endpoint;
  } else if (endpoint && endpoint.path) {
    targetPath = endpoint.path;
    method = endpoint.method || method;
  } else {
    throw new Error('Invalid endpoint format');
  }

  const isLegacyOptionsObject =
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    (Object.prototype.hasOwnProperty.call(data, 'method') ||
      Object.prototype.hasOwnProperty.call(data, 'body') ||
      Object.prototype.hasOwnProperty.call(data, 'headers'));

  const payload =
    data && typeof data === 'object' && !Array.isArray(data) && !isLegacyOptionsObject
      ? { ...data }
      : {};

  let url = buildUrl(targetPath);

  if (payload.params) {
    url = applyPathParams(url, payload.params);
    delete payload.params;
  }

  const headers = new Headers();

  if (isLegacyOptionsObject) {
    const legacyOptions = data || {};
    const legacyHeaders = legacyOptions.headers || {};
    const shouldSkipAuth = Boolean(legacyHeaders.skipAuth || customHeaders.skipAuth);

    Object.entries({ ...legacyHeaders, ...customHeaders }).forEach(([key, value]) => {
      if (key === 'skipAuth' || value === undefined || value === null) return;
      headers.set(key, value);
    });

    if (!headers.has('Authorization') && !shouldSkipAuth) {
      const token = getAuthToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }

    if (!headers.has('Content-Type') && legacyOptions.body && !(legacyOptions.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    if (url.includes('ngrok')) {
      headers.set('ngrok-skip-browser-warning', 'true');
    }

    const response = await fetch(url, {
      ...legacyOptions,
      headers,
    });

    return parseResponse(response);
  }

  const shouldSkipAuth = Boolean(customHeaders.skipAuth);
  delete customHeaders.skipAuth;

  Object.entries(customHeaders).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    headers.set(key, value);
  });

  if (!headers.has('Authorization') && !shouldSkipAuth) {
    const token = getAuthToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const finalMethod = String(method || 'GET').toUpperCase();
  const options = { method: finalMethod, headers };

  if (finalMethod === 'GET') {
    url = appendQueryString(url, payload);
  } else if (Object.keys(payload).length > 0) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    options.body = JSON.stringify(payload);
  }

  if (url.includes('ngrok')) {
    headers.set('ngrok-skip-browser-warning', 'true');
  }

  const response = await fetch(url, options);
  return parseResponse(response);
};

export const uploadFiles = async (endpoint, dataInput = {}, extraHeaders = {}) => {
  let method = 'POST';
  let targetPath = '';

  if (typeof endpoint === 'string') {
    targetPath = endpoint;
  } else if (endpoint && endpoint.path) {
    targetPath = endpoint.path;
    method = endpoint.method || method;
  } else {
    throw new Error('Invalid endpoint format');
  }

  const data = { ...(dataInput || {}) };
  let url = buildUrl(targetPath);

  if (data.params) {
    url = applyPathParams(url, data.params);
    delete data.params;
  }

  const headers = new Headers();
  Object.entries(extraHeaders || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || key === 'skipAuth') return;
    headers.set(key, value);
  });

  const shouldSkipAuth = Boolean(extraHeaders?.skipAuth);
  if (!headers.has('Authorization') && !shouldSkipAuth) {
    const token = getAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  headers.delete('Content-Type');

  if (url.includes('ngrok')) {
    headers.set('ngrok-skip-browser-warning', 'true');
  }

  let formData;
  if (dataInput instanceof FormData) {
    formData = dataInput;
  } else {
    formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value === null || value === undefined) return;

      if (value instanceof FileList) {
        Array.from(value).forEach((file) => formData.append(key, file));
        return;
      }

      if (Array.isArray(value)) {
        value.forEach((item) => formData.append(key, item));
        return;
      }

      formData.append(key, value);
    });
  }

  const response = await fetch(url, {
    method: String(method || 'POST').toUpperCase(),
    headers,
    body: formData,
  });

  return parseResponse(response);
};

export { API_BASE_URL };