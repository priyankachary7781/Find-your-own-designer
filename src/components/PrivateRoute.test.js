import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import PrivateRoute from "./PrivateRoute";
import { logout, resetSessionExpiredHandling } from "../auth/authSession";

function makeJwt(expOffsetSeconds) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "1", exp: now + expOffsetSeconds })}.signature`;
}

function setSession(role, token) {
  localStorage.setItem("authToken", token || makeJwt(3600));
  localStorage.setItem("authUser", JSON.stringify({ id: "1", role, name: "Test User", email: "test@example.com", isActive: true }));
}

function LoginProbe() {
  const location = useLocation();
  const from = location.state?.from || "";
  const reason = location.state?.reason || "";
  return <div>Login Page from={from} reason={reason}</div>;
}

function renderRoutes(entry) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route path="/designer/:id" element={<div>Public Designer Profile</div>} />
        <Route element={<PrivateRoute allowedRoles={["CUSTOMER"]} />}>
          <Route path="/customer/home" element={<div>Customer Home</div>} />
          <Route path="/customer/wishlist" element={<div>Customer Wishlist</div>} />
        </Route>
        <Route element={<PrivateRoute allowedRoles={["TAILOR"]} />}>
          <Route path="/requests" element={<div>Designer Requests</div>} />
          <Route path="/my-orders" element={<div>Designer Orders</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetSessionExpiredHandling();
});

describe("PrivateRoute", () => {
  it("redirects an anonymous user from a protected route to login preserving the destination", () => {
    renderRoutes("/customer/wishlist");

    expect(screen.getByText(/Login Page/)).toHaveTextContent("from=/customer/wishlist");
    expect(screen.queryByText("Customer Wishlist")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBe("/customer/wishlist");
  });

  it("allows a customer on customer routes", () => {
    setSession("CUSTOMER");
    renderRoutes("/customer/home");

    expect(screen.getByText("Customer Home")).toBeInTheDocument();
  });

  it("redirects a customer away from designer-only routes to the customer dashboard", () => {
    setSession("CUSTOMER");
    renderRoutes("/requests");

    expect(screen.getByText("Customer Home")).toBeInTheDocument();
    expect(screen.queryByText("Designer Requests")).not.toBeInTheDocument();
  });

  it("allows a designer on designer routes", () => {
    setSession("TAILOR");
    renderRoutes("/requests");

    expect(screen.getByText("Designer Requests")).toBeInTheDocument();
  });

  it("redirects a designer away from customer-only routes to the designer dashboard", () => {
    setSession("TAILOR");
    renderRoutes("/customer/home");

    expect(screen.getByText("Designer Requests")).toBeInTheDocument();
    expect(screen.queryByText("Customer Home")).not.toBeInTheDocument();
  });

  it("rejects an expired token, clears auth state and reports the session-expired reason", () => {
    setSession("CUSTOMER", makeJwt(-3600));
    renderRoutes("/customer/home");

    expect(screen.getByText(/Login Page/)).toHaveTextContent("reason=session-expired");
    expect(screen.getByText(/Login Page/)).toHaveTextContent("from=/customer/home");
    expect(screen.queryByText("Customer Home")).not.toBeInTheDocument();
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("authUser")).toBeNull();
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBe("/customer/home");
  });

  it("rejects an inactive account as an invalid session", () => {
    localStorage.setItem("authToken", makeJwt(3600));
    localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER", isActive: false }));
    renderRoutes("/customer/home");

    expect(screen.getByText(/Login Page/)).toHaveTextContent("reason=session-expired");
    expect(localStorage.getItem("authToken")).toBeNull();
  });

  it("after logout, re-rendering a protected route (back navigation) redirects to login", () => {
    setSession("CUSTOMER");
    localStorage.setItem("token", "legacy-token");
    renderRoutes("/customer/home");
    expect(screen.getByText("Customer Home")).toBeInTheDocument();

    act(() => {
      logout();
    });

    expect(screen.getByText(/Login Page/)).toHaveTextContent("from=/customer/home");
    expect(screen.queryByText("Customer Home")).not.toBeInTheDocument();
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("authUser")).toBeNull();
  });

  it("allows a new user to use a protected route after logging in cleanly post-logout", () => {
    setSession("CUSTOMER");
    act(() => {
      logout();
    });

    setSession("TAILOR");
    renderRoutes("/requests");

    expect(screen.getByText("Designer Requests")).toBeInTheDocument();
  });

  it.each([
    ["anonymous visitor", null],
    ["customer", "CUSTOMER"],
    ["designer", "TAILOR"],
  ])("allows a %s to open the public designer profile", (label, role) => {
    if (role) setSession(role);
    renderRoutes("/designer/abc123");

    expect(screen.getByText("Public Designer Profile")).toBeInTheDocument();
    expect(screen.queryByText(/Login Page/)).not.toBeInTheDocument();
  });
});
