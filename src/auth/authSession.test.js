import {
  classifyPath,
  getAuthState,
  homeForRole,
  isPathAllowedForRole,
  isTokenExpired,
  normalizeRole,
  sanitizeRedirect,
} from "./authSession";

function makeJwt(payload) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.signature`;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("normalizeRole", () => {
  it("accepts canonical backend roles", () => {
    expect(normalizeRole("CUSTOMER")).toBe("CUSTOMER");
    expect(normalizeRole("TAILOR")).toBe("TAILOR");
  });

  it("maps the designer alias and rejects unknown roles", () => {
    expect(normalizeRole("designer")).toBe("TAILOR");
    expect(normalizeRole("ADMIN")).toBeNull();
    expect(normalizeRole(undefined)).toBeNull();
    expect(normalizeRole(123)).toBeNull();
  });
});

describe("homeForRole", () => {
  it("returns the existing post-login dashboards", () => {
    expect(homeForRole("CUSTOMER")).toBe("/customer/home");
    expect(homeForRole("TAILOR")).toBe("/requests");
    expect(homeForRole("DESIGNER")).toBe("/requests");
  });

  it("falls back to login for unknown roles", () => {
    expect(homeForRole("ADMIN")).toBe("/login");
  });
});

describe("classifyPath and isPathAllowedForRole", () => {
  it("classifies customer, designer and public paths", () => {
    expect(classifyPath("/customer/home")).toBe("CUSTOMER");
    expect(classifyPath("/customer/orders")).toBe("CUSTOMER");
    expect(classifyPath("/requests")).toBe("TAILOR");
    expect(classifyPath("/profile/abc")).toBe("TAILOR");
    expect(classifyPath("/designer/xyz")).toBe("public");
    expect(classifyPath("/explore")).toBe("public");
    expect(classifyPath("/login")).toBe("public");
  });

  it("does not treat look-alike prefixes as protected role paths", () => {
    expect(classifyPath("/customerXYZ")).toBe("unknown");
    expect(classifyPath("/homeXYZ")).toBe("unknown");
  });

  it("allows only the matching role on classified paths", () => {
    expect(isPathAllowedForRole("/customer/home", "CUSTOMER")).toBe(true);
    expect(isPathAllowedForRole("/customer/home", "TAILOR")).toBe(false);
    expect(isPathAllowedForRole("/requests", "TAILOR")).toBe(true);
    expect(isPathAllowedForRole("/requests", "CUSTOMER")).toBe(false);
    expect(isPathAllowedForRole("/designer/xyz", "CUSTOMER")).toBe(true);
    expect(isPathAllowedForRole("/designer/xyz", "TAILOR")).toBe(true);
    expect(isPathAllowedForRole("/anything", "ADMIN")).toBe(false);
  });
});

describe("sanitizeRedirect", () => {
  it("preserves a same-role internal destination including query strings", () => {
    expect(sanitizeRedirect("/customer/wishlist?x=1", "CUSTOMER")).toBe("/customer/wishlist?x=1");
    expect(sanitizeRedirect("/my-orders", "TAILOR")).toBe("/my-orders");
    expect(sanitizeRedirect("/designer/xyz", "CUSTOMER")).toBe("/designer/xyz");
  });

  it("falls back to the role home for the opposite role destination", () => {
    expect(sanitizeRedirect("/requests", "CUSTOMER")).toBe("/customer/home");
    expect(sanitizeRedirect("/customer/home", "TAILOR")).toBe("/requests");
  });

  it("rejects external, protocol-relative and auth-page destinations", () => {
    expect(sanitizeRedirect("https://evil.example/phish", "CUSTOMER")).toBe("/customer/home");
    expect(sanitizeRedirect("//evil.example/phish", "TAILOR")).toBe("/requests");
    expect(sanitizeRedirect("/login", "CUSTOMER")).toBe("/customer/home");
    expect(sanitizeRedirect("/signup", "TAILOR")).toBe("/requests");
    expect(sanitizeRedirect("customer/home", "CUSTOMER")).toBe("/customer/home");
    expect(sanitizeRedirect(null, "CUSTOMER")).toBe("/customer/home");
    expect(sanitizeRedirect(undefined, "TAILOR")).toBe("/requests");
  });
});

describe("isTokenExpired", () => {
  it("detects expired and future JWTs", () => {
    const now = Math.floor(Date.now() / 1000);
    expect(isTokenExpired(makeJwt({ exp: now - 60 }))).toBe(true);
    expect(isTokenExpired(makeJwt({ exp: now + 3600 }))).toBe(false);
  });

  it("treats malformed JWT-shaped tokens as expired and missing tokens as expired", () => {
    expect(isTokenExpired("aaa.not-json.bbb")).toBe(true);
    expect(isTokenExpired("")).toBe(true);
    expect(isTokenExpired(null)).toBe(true);
  });

  it("does not expire opaque non-JWT tokens client-side", () => {
    expect(isTokenExpired("opaque-token-value")).toBe(false);
  });
});

describe("getAuthState", () => {
  it("reports unauthenticated when no token is stored", () => {
    expect(getAuthState()).toMatchObject({ status: "unauthenticated", isAuthenticated: false });
  });

  it("reports authenticated for a valid stored session", () => {
    const now = Math.floor(Date.now() / 1000);
    localStorage.setItem("authToken", makeJwt({ exp: now + 3600 }));
    localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER", isActive: true }));
    expect(getAuthState()).toMatchObject({ status: "authenticated", role: "CUSTOMER", isAuthenticated: true });
  });

  it("reports expired for an expired JWT, inactive account, or corrupt stored user", () => {
    const now = Math.floor(Date.now() / 1000);
    localStorage.setItem("authToken", makeJwt({ exp: now - 10 }));
    localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER" }));
    expect(getAuthState().status).toBe("expired");

    localStorage.setItem("authToken", makeJwt({ exp: now + 3600 }));
    localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER", isActive: false }));
    expect(getAuthState().status).toBe("expired");

    localStorage.setItem("authUser", "{broken json");
    expect(getAuthState().status).toBe("expired");
  });
});
