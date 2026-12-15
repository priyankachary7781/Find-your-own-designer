export const TOKEN_KEY = "authToken";
export const LEGACY_TOKEN_KEY = "token";
export const USER_KEY = "authUser";
export const AUTH_CHANGED_EVENT = "authChanged";
export const SESSION_EXPIRED_EVENT = "authSessionExpired";
export const SESSION_EXPIRED_REASON = "session-expired";

const PENDING_REDIRECT_KEY = "authRedirectAfterLogin";
const REDIRECT_REASON_KEY = "authRedirectReason";

export const ROLE_HOME = {
  CUSTOMER: "/customer/home",
  TAILOR: "/requests",
};

const AUTH_PAGES = ["/login", "/signup", "/auth"];

const CUSTOMER_PREFIXES = ["/customer"];
const DESIGNER_PREFIXES = [
  "/home",
  "/wishlist",
  "/smart-calendar",
  "/messages",
  "/profile",
  "/my-orders",
  "/requests",
  "/edit-profile",
];

let sessionExpiredHandled = false;

function storageGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    return null;
  }
  return value;
}

function storageRemove(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    return null;
  }
  return null;
}

function hasPrefix(path, prefix) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

function pathOnlyOf(value) {
  return String(value).split(/[?#]/)[0];
}

function isSafeInternalPath(value) {
  if (typeof value !== "string") return false;
  const target = value.trim();
  if (!target || !target.startsWith("/") || target.startsWith("//")) return false;
  if (target.includes("\\") || target.includes("://")) return false;
  if (/[\s\u007f]/.test(target)) return false;
  const lower = target.toLowerCase();
  if (lower.includes("%2f") || lower.includes("%5c")) return false;
  return true;
}

export function normalizeRole(role) {
  if (typeof role !== "string") return null;
  const normalized = role.trim().toUpperCase();
  if (normalized === "CUSTOMER") return "CUSTOMER";
  if (normalized === "TAILOR" || normalized === "DESIGNER") return "TAILOR";
  return null;
}

export function homeForRole(role) {
  const normalized = normalizeRole(role);
  return normalized ? ROLE_HOME[normalized] : "/login";
}

export function classifyPath(pathname) {
  if (typeof pathname !== "string" || !pathname.startsWith("/")) return "unknown";
  const path = pathOnlyOf(pathname);
  if (path === "/" || path === "/explore" || AUTH_PAGES.includes(path)) return "public";
  if (hasPrefix(path, "/designer")) return "public";
  if (CUSTOMER_PREFIXES.some((prefix) => hasPrefix(path, prefix))) return "CUSTOMER";
  if (DESIGNER_PREFIXES.some((prefix) => hasPrefix(path, prefix))) return "TAILOR";
  return "unknown";
}

export function isPathAllowedForRole(pathname, role) {
  const normalized = normalizeRole(role);
  if (!normalized) return false;
  const classification = classifyPath(pathname);
  if (classification === "public" || classification === "unknown") return true;
  return classification === normalized;
}

export function sanitizeRedirect(candidate, role) {
  const home = homeForRole(role);
  let target = candidate;
  if (target && typeof target === "object") {
    target = `${target.pathname || ""}${target.search || ""}`;
  }
  if (!isSafeInternalPath(target)) return home;
  const trimmed = target.trim();
  const pathOnly = pathOnlyOf(trimmed);
  if (!pathOnly || pathOnly === "/" || AUTH_PAGES.includes(pathOnly)) return home;
  const normalized = normalizeRole(role);
  const classification = classifyPath(pathOnly);
  if (normalized && (classification === "CUSTOMER" || classification === "TAILOR") && classification !== normalized) {
    return home;
  }
  return trimmed;
}

export function decodeJwtPayload(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const decoded = typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function isTokenExpired(token, nowMs = Date.now()) {
  if (!token || typeof token !== "string") return true;
  if (token.split(".").length !== 3) return false;
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= nowMs;
}

export function getStoredToken() {
  return storageGet(localStorage, TOKEN_KEY) || storageGet(localStorage, LEGACY_TOKEN_KEY);
}

export function getStoredUser() {
  const raw = storageGet(localStorage, USER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getAuthState() {
  const token = getStoredToken();
  const user = getStoredUser();
  const role = user ? normalizeRole(user.role) : null;
  if (!token) {
    return { token: null, user, role, status: "unauthenticated", isAuthenticated: false, isExpired: false };
  }
  const expired = isTokenExpired(token) || !user || !role || user.isActive === false;
  return {
    token,
    user,
    role,
    status: expired ? "expired" : "authenticated",
    isAuthenticated: !expired,
    isExpired: expired,
  };
}

export function setAuthState(token, user) {
  sessionExpiredHandled = false;
  storageSet(localStorage, TOKEN_KEY, token);
  storageRemove(localStorage, LEGACY_TOKEN_KEY);
  storageSet(localStorage, USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuthState({ dispatch = true } = {}) {
  storageRemove(localStorage, TOKEN_KEY);
  storageRemove(localStorage, LEGACY_TOKEN_KEY);
  storageRemove(localStorage, USER_KEY);
  if (dispatch) {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function setPendingRedirect(path) {
  if (!isSafeInternalPath(path)) return null;
  const pathOnly = pathOnlyOf(path.trim());
  if (pathOnly === "/" || AUTH_PAGES.includes(pathOnly)) return null;
  return storageSet(sessionStorage, PENDING_REDIRECT_KEY, path.trim());
}

export function getPendingRedirect() {
  return storageGet(sessionStorage, PENDING_REDIRECT_KEY);
}

export function consumePendingRedirect() {
  const pending = getPendingRedirect();
  storageRemove(sessionStorage, PENDING_REDIRECT_KEY);
  return pending;
}

export function setRedirectReason(reason) {
  return storageSet(sessionStorage, REDIRECT_REASON_KEY, reason);
}

export function getRedirectReason() {
  return storageGet(sessionStorage, REDIRECT_REASON_KEY);
}

export function clearPendingRedirect() {
  storageRemove(sessionStorage, PENDING_REDIRECT_KEY);
  storageRemove(sessionStorage, REDIRECT_REASON_KEY);
}

export function resetSessionExpiredHandling() {
  sessionExpiredHandled = false;
}

export function handleSessionExpired(from) {
  if (sessionExpiredHandled) return false;
  sessionExpiredHandled = true;
  let current = typeof from === "string" && from ? from : null;
  if (!current) {
    try {
      current = `${window.location.pathname}${window.location.search || ""}`;
    } catch {
      current = null;
    }
  }
  clearAuthState({ dispatch: false });
  const preserved = current ? setPendingRedirect(current) : null;
  setRedirectReason(SESSION_EXPIRED_REASON);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: { reason: SESSION_EXPIRED_REASON, from: preserved },
    })
  );
  return true;
}

export function logout() {
  resetSessionExpiredHandling();
  clearPendingRedirect();
  clearAuthState({ dispatch: true });
}
