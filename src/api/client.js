export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const CSRF_COOKIE_NAME = import.meta.env.VITE_CSRF_COOKIE_NAME || 'azpd_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export class ApiError extends Error {
  constructor(message, { status, code, details, payload } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.payload = payload;
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return null;

  const prefix = `${name}=`;
  const match = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(prefix));

  if (!match) return null;

  return decodeURIComponent(match.slice(prefix.length));
}

function buildUrl(path) {
  if (/^https?:\/\//.test(path)) return path;
  const normalized =
    API_BASE_URL.endsWith('/api') && path.startsWith('/api/')
      ? path.slice(4)
      : path.startsWith('/')
        ? path
        : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

async function parseResponse(response) {
  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

export async function apiRequest(path, options = {}) {
  const {
    body,
    headers: providedHeaders,
    method: requestedMethod = 'GET',
    ...requestOptions
  } = options;

  const method = requestedMethod.toUpperCase();
  const headers = new Headers(providedHeaders);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }

  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
  }

  const serializedBody =
    body === undefined ? undefined : isFormData ? body : JSON.stringify(body);

  const response = await fetch(buildUrl(path), {
    ...requestOptions,
    method,
    headers,
    credentials: 'include',
    body: serializedBody,
  });

  const payload = await parseResponse(response);

  if (!response.ok) {
    const error = payload?.error;

    throw new ApiError(error?.message || `Request failed with status ${response.status}`, {
      status: response.status,
      code: error?.code || 'REQUEST_FAILED',
      details: error?.details,
      payload,
    });
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
