import api from "./api";
import { resetSessionExpiredHandling, setAuthState } from "../auth/authSession";

function jsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  };
}

function makeJwt() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "1", exp: now + 3600 })}.signature`;
}

describe("api.delete request body (Phase 4A regression)", () => {
  beforeEach(() => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => ({ message: "ok" }),
    }));
    localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("sends an explicit JSON body with DELETE", async () => {
    await api.delete("/upload", { body: JSON.stringify({ publicId: "find-your-own-designer/customer/photo1" }) });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const init = global.fetch.mock.calls[0][1];
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(init.body)).toEqual({ publicId: "find-your-own-designer/customer/photo1" });
  });

  it("serializes a legacy { data } payload into the DELETE body", async () => {
    await api.delete("/upload", { data: { publicId: "find-your-own-designer/customer/photo2" } });

    const init = global.fetch.mock.calls[0][1];
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(init.body)).toEqual({ publicId: "find-your-own-designer/customer/photo2" });
  });

  it("omits the body when no payload is provided", async () => {
    await api.delete("/upload");

    const init = global.fetch.mock.calls[0][1];
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
  });
});

describe("api 401/403 handling (Phase 4B)", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetSessionExpiredHandling();
    window.history.pushState({}, "", "/customer/home");
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.history.pushState({}, "", "/");
  });

  it("clears auth state and signals session expiry on an authenticated 401", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    localStorage.setItem("token", "legacy-token");
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(401, { message: "Token has expired" }));

    await expect(api.get("/profile/me")).rejects.toThrow("Token has expired");

    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("authUser")).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(onExpired.mock.calls[0][0].detail).toMatchObject({ reason: "session-expired", from: "/customer/home" });
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBe("/customer/home");
    expect(sessionStorage.getItem("authRedirectReason")).toBe("session-expired");
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("only signals session expiry once for simultaneous authenticated 401s", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(401, { message: "Token has expired" }));

    const results = await Promise.allSettled([
      api.get("/profile/me"),
      api.get("/orders"),
      api.post("/orders", { dressType: "Gown" }),
    ]);

    expect(results.every((result) => result.status === "rejected")).toBe(true);
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("authToken")).toBeNull();
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("does not clear auth state or signal expiry on a 403 authorization error", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(403, { message: "Forbidden" }));

    await expect(api.get("/orders")).rejects.toThrow("Forbidden");

    expect(localStorage.getItem("authToken")).toBeTruthy();
    expect(localStorage.getItem("authUser")).toBeTruthy();
    expect(onExpired).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBeNull();
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("does not treat a 401 from the public login endpoint as an expired session", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(401, { message: "Invalid email or password" }));

    await expect(api.post("/auth/login", { email: "a@b.com", password: "wrong" })).rejects.toThrow("Invalid email or password");

    expect(localStorage.getItem("authToken")).toBeTruthy();
    expect(onExpired).not.toHaveBeenCalled();
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("does not interfere with public endpoints returning 401", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(401, { message: "Unauthorized" }));

    await expect(api.get("/tailors")).rejects.toThrow("Unauthorized");

    expect(localStorage.getItem("authToken")).toBeTruthy();
    expect(onExpired).not.toHaveBeenCalled();
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("does not signal expiry for an unauthenticated 401", async () => {
    const onExpired = jest.fn();
    window.addEventListener("authSessionExpired", onExpired);
    global.fetch = jest.fn(async () => jsonResponse(401, { message: "Authentication required" }));

    await expect(api.get("/profile/me")).rejects.toThrow("Authentication required");

    expect(onExpired).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBeNull();
    window.removeEventListener("authSessionExpired", onExpired);
  });

  it("preserves the thrown error contract (status and payload) on failures", async () => {
    setAuthState(makeJwt(), { id: "1", role: "CUSTOMER" });
    global.fetch = jest.fn(async () => jsonResponse(403, { message: "Forbidden", code: "NO_ACCESS" }));

    const error = await api.get("/orders").catch((caught) => caught);

    expect(error.status).toBe(403);
    expect(error.payload).toEqual({ message: "Forbidden", code: "NO_ACCESS" });
  });
});
