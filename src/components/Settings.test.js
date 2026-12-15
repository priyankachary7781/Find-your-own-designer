import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Settings from "./Settings";
import api from "../services/api";

jest.mock("../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

function makeJwt() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "1", exp: now + 3600 })}.signature`;
}

const customerUser = {
  id: "1",
  _id: "1",
  name: "Casey Customer",
  email: "casey@example.com",
  phone: "555-0100",
  location: "Austin",
  bio: "",
  role: "CUSTOMER",
  isActive: true,
  profileImage: "",
};

function renderSettings() {
  return render(
    <MemoryRouter initialEntries={["/customer/settings"]}>
      <Routes>
        <Route path="/customer/settings" element={<Settings />} />
        <Route path="/customer/profile" element={<div>Customer Profile Page</div>} />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem("authToken", makeJwt());
  localStorage.setItem("authUser", JSON.stringify(customerUser));
});

describe("Settings page", () => {
  it("renders account details from the profile API instead of a blank page", async () => {
    api.get.mockResolvedValue({ user: customerUser });
    renderSettings();

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(await screen.findByText("casey@example.com")).toBeInTheDocument();
    expect(screen.getByText("Casey Customer")).toBeInTheDocument();
    expect(screen.getByText("Customer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log Out" })).toBeInTheDocument();
  });

  it("links customers to their profile for viewing and editing", async () => {
    api.get.mockResolvedValue({ user: customerUser });
    renderSettings();

    const view = await screen.findByRole("link", { name: "View Profile" });
    const edit = screen.getByRole("link", { name: "Edit Profile" });
    expect(view).toHaveAttribute("href", "/customer/profile");
    expect(edit).toHaveAttribute("href", "/customer/profile");
  });

  it("logs out through the shared session cleanup and returns to login", async () => {
    api.get.mockResolvedValue({ user: customerUser });
    renderSettings();

    fireEvent.click(await screen.findByRole("button", { name: "Log Out" }));

    expect(await screen.findByText("Login Page")).toBeInTheDocument();
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("authUser")).toBeNull();
  });

  it("shows a recoverable error state when the profile request fails", async () => {
    api.get.mockRejectedValue(new Error("network down"));
    renderSettings();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();

    api.get.mockResolvedValue({ user: customerUser });
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(await screen.findByText("casey@example.com")).toBeInTheDocument();
  });
});
