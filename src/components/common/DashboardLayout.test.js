import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";

const items = [
  { name: "Home", path: "/customer/home", label: "Home" },
  { name: "Messages", path: "/customer/messages", label: "Messages" },
];

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={["/customer/home"]}>
      <Routes>
        <Route
          element={<DashboardLayout items={items} outletContext={{ user: { name: "Test User", email: "test@example.com", role: "CUSTOMER" } }} />}
        >
          <Route path="/customer/home" element={<div>Page Body</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

beforeAll(() => {
  Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true });
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER", isActive: true }));
});

describe("DashboardLayout sidebar alignment", () => {
  it("offsets content for the expanded sidebar on desktop", () => {
    const { container } = renderLayout();

    expect(screen.getByText("Page Body")).toBeInTheDocument();
    expect(container.querySelector(".dashboard-layout__content")).toHaveClass("dashboard-layout__content--sidebar-open");
    expect(container.querySelector(".sidebar")).toHaveClass("sidebar--open");
  });

  it("repositions content when the sidebar collapses", () => {
    const { container } = renderLayout();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(container.querySelector(".dashboard-layout__content")).toHaveClass("dashboard-layout__content--sidebar-collapsed");
    expect(container.querySelector(".dashboard-layout__content")).not.toHaveClass("dashboard-layout__content--sidebar-open");
    expect(container.querySelector(".sidebar")).toHaveClass("sidebar--collapsed");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("renders the header, sidebar and main regions without overlap hooks missing", () => {
    const { container } = renderLayout();

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(container.querySelector(".sidebar")).toBeInTheDocument();
  });

  it("points the footer Settings link at the customer settings route for customers", () => {
    renderLayout();

    const settingsLink = screen.getByRole("link", { name: /Settings/i });
    expect(settingsLink).toHaveAttribute("href", "/customer/settings");
  });
});
