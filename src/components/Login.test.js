import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Login from "./Login";
import api from "../services/api";

jest.mock("../services/api", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

function makeJwt() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "1", exp: now + 3600 })}.signature`;
}

function SignupMarker() {
  const location = useLocation();
  return <div>Signup role={new URLSearchParams(location.search).get("role")}</div>;
}

function renderLogin(entry) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignupMarker />} />
        <Route path="/customer/home" element={<div>Customer Dashboard</div>} />
        <Route path="/customer/wishlist" element={<div>Customer Wishlist</div>} />
        <Route path="/requests" element={<div>Designer Dashboard</div>} />
        <Route path="/my-orders" element={<div>Designer Orders</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function submitLogin() {
  fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
  fireEvent.click(screen.getByRole("button", { name: "Log In" }));
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("Login redirect behaviour", () => {
  it("redirects a customer to the originally requested customer destination", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "1", role: "CUSTOMER" } });
    renderLogin({ pathname: "/login", state: { from: "/customer/wishlist" } });

    await submitLogin();

    expect(await screen.findByText("Customer Wishlist")).toBeInTheDocument();
    expect(localStorage.getItem("authToken")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("authUser"))).toMatchObject({ role: "CUSTOMER" });
  });

  it("redirects a designer to the originally requested designer destination", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderLogin({ pathname: "/login", state: { from: "/my-orders" } });

    await submitLogin();

    expect(await screen.findByText("Designer Orders")).toBeInTheDocument();
  });

  it("falls back to the role dashboard when a customer requested a designer-only destination", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "1", role: "CUSTOMER" } });
    renderLogin({ pathname: "/login", state: { from: "/requests" } });

    await submitLogin();

    expect(await screen.findByText("Customer Dashboard")).toBeInTheDocument();
  });

  it("falls back to the role dashboard when a designer requested a customer-only destination", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderLogin({ pathname: "/login", state: { from: "/customer/home" } });

    await submitLogin();

    expect(await screen.findByText("Designer Dashboard")).toBeInTheDocument();
  });

  it("uses the stored pending destination when no navigation state is present", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "1", role: "CUSTOMER" } });
    sessionStorage.setItem("authRedirectAfterLogin", "/customer/wishlist");
    renderLogin("/login");

    await submitLogin();

    expect(await screen.findByText("Customer Wishlist")).toBeInTheDocument();
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBeNull();
  });

  it("rejects unsafe external redirect destinations", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "1", role: "CUSTOMER" } });
    renderLogin({ pathname: "/login", state: { from: "https://evil.example/phish" } });

    await submitLogin();

    expect(await screen.findByText("Customer Dashboard")).toBeInTheDocument();
  });

  it("defaults to the role dashboard when no destination was requested", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderLogin("/login");

    await submitLogin();

    expect(await screen.findByText("Designer Dashboard")).toBeInTheDocument();
  });

  it("shows a clear session-expired message when redirected after expiry", () => {
    renderLogin({ pathname: "/login", state: { from: "/customer/home", reason: "session-expired" } });

    expect(screen.getByRole("alert")).toHaveTextContent("Your session has expired. Please log in again.");
  });

  it("shows the session-expired message from the stored redirect reason after a refresh", () => {
    sessionStorage.setItem("authRedirectReason", "session-expired");
    renderLogin("/login?reason=session-expired");

    expect(screen.getByRole("alert")).toHaveTextContent("Your session has expired");
  });

  it("preselects the tailor account type when arriving as a designer", () => {
    renderLogin("/login?role=designer");

    expect(screen.getByLabelText("Account type")).toHaveValue("TAILOR");
  });

  it("preserves the designer role on the Sign Up link", async () => {
    renderLogin("/login?role=designer");

    fireEvent.click(screen.getByText("Sign Up"));

    expect(await screen.findByText("Signup role=designer")).toBeInTheDocument();
  });

  it("carries the customer role on the Sign Up link by default", async () => {
    renderLogin("/login");

    fireEvent.click(screen.getByText("Sign Up"));

    expect(await screen.findByText("Signup role=customer")).toBeInTheDocument();
  });

  it("preserves a manually selected tailor account type on the Sign Up link", async () => {
    renderLogin("/login");

    fireEvent.change(screen.getByLabelText("Account type"), { target: { value: "TAILOR" } });
    fireEvent.click(screen.getByText("Sign Up"));

    expect(await screen.findByText("Signup role=designer")).toBeInTheDocument();
  });
});
