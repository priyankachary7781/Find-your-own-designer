import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Signup from "./Signup";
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

function renderSignup(entry) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/customer/home" element={<div>Customer Dashboard</div>} />
        <Route path="/requests" element={<div>Designer Dashboard</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillAndSubmit() {
  fireEvent.change(screen.getByPlaceholderText("Full Name"), { target: { value: "Test User" } });
  fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
  fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "password123" } });
  fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("Signup role selection", () => {
  it("preselects the tailor account type from ?role=designer and registers as TAILOR", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderSignup("/signup?role=designer");

    expect(screen.getByLabelText("Account type")).toHaveValue("TAILOR");
    expect(screen.getByText("designer")).toBeInTheDocument();

    await fillAndSubmit();

    expect(api.post).toHaveBeenCalledWith(
      "/auth/register",
      expect.objectContaining({ email: "test@example.com", role: "TAILOR" })
    );
    expect(await screen.findByText("Designer Dashboard")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("authUser"))).toMatchObject({ role: "TAILOR" });
  });

  it("defaults to customer on a direct /signup visit", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "1", role: "CUSTOMER" } });
    renderSignup("/signup");

    expect(screen.getByLabelText("Account type")).toHaveValue("CUSTOMER");

    await fillAndSubmit();

    expect(api.post).toHaveBeenCalledWith(
      "/auth/register",
      expect.objectContaining({ email: "test@example.com", role: "CUSTOMER" })
    );
    expect(await screen.findByText("Customer Dashboard")).toBeInTheDocument();
  });

  it("lets a direct visitor switch to the tailor account type before submitting", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderSignup("/signup");

    fireEvent.change(screen.getByLabelText("Account type"), { target: { value: "TAILOR" } });
    await fillAndSubmit();

    expect(api.post).toHaveBeenCalledWith(
      "/auth/register",
      expect.objectContaining({ email: "test@example.com", role: "TAILOR" })
    );
    expect(await screen.findByText("Designer Dashboard")).toBeInTheDocument();
  });

  it("redirects from the server-returned role, not the selected role", async () => {
    api.post.mockResolvedValue({ token: makeJwt(), user: { id: "2", role: "TAILOR" } });
    renderSignup("/signup?role=customer");

    fireEvent.change(screen.getByLabelText("Account type"), { target: { value: "TAILOR" } });
    await fillAndSubmit();

    expect(await screen.findByText("Designer Dashboard")).toBeInTheDocument();
  });
});
