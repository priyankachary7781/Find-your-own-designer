import { getStoredToken, handleSessionExpired } from "../auth/authSession";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";

const PUBLIC_API_PREFIXES = ["/auth/login", "/auth/register", "/tailors"];

function isPublicApiPath(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return PUBLIC_API_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`) || normalized.startsWith(`${prefix}?`)
  );
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getStoredToken();

  if (token) headers.set("Authorization", `Bearer ${token}`);

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body != null && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach the backend at ${API_BASE_URL}. Check that it is running, its database configuration is valid, and CORS allows this app.`);
    }
    throw error;
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    if (response.status === 401 && token && !isPublicApiPath(path)) {
      handleSessionExpired(`${window.location.pathname}${window.location.search || ""}`);
    }
    const error = new Error(payload?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

const api = {
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),
  post: (path, body, options = {}) => request(path, {
    ...options,
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),
  put: (path, body, options = {}) => request(path, {
    ...options,
    method: "PUT",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),
  patch: (path, body, options = {}) => request(path, {
    ...options,
    method: "PATCH",
    body: body instanceof FormData ? body : JSON.stringify(body),
  }),
  delete: (path, options = {}) => {
    const { data, ...rest } = options;
    return request(path, {
      ...rest,
      method: "DELETE",
      body:
        rest.body !== undefined
          ? rest.body
          : data !== undefined
            ? JSON.stringify(data)
            : undefined,
    });
  },
};

export { API_BASE_URL, request };
export default api;