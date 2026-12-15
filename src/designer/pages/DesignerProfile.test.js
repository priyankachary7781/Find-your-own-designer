import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import DesignerProfile from "./DesignerProfile";
import api from "../../services/api";
import { resetSessionExpiredHandling } from "../../auth/authSession";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

function makeJwt() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "1", exp: now + 3600 })}.signature`;
}

function setSession(role) {
  localStorage.setItem("authToken", makeJwt());
  localStorage.setItem("authUser", JSON.stringify({ id: "1", role, name: "Test User", email: "test@example.com", isActive: true }));
}

function LoginProbe() {
  const location = useLocation();
  return <div>Login Page from={location.state?.from || ""} reason={location.state?.reason || ""}</div>;
}

function CustomerMessagesProbe() {
  const location = useLocation();
  return <div>Customer Messages conversationId={new URLSearchParams(location.search).get("conversationId") || ""}</div>;
}

function DesignerMessagesProbe() {
  return <div>Designer Messages Inbox</div>;
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={["/designer/u1"]}>
      <Routes>
        <Route path="/designer/:id" element={<DesignerProfile />} />
        <Route path="/login" element={<LoginProbe />} />
        <Route path="/customer/messages" element={<CustomerMessagesProbe />} />
        <Route path="/messages" element={<DesignerMessagesProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillRequestForm() {
  fireEvent.change(screen.getByPlaceholderText(/Bridal Lehenga/), { target: { value: "Bridal Lehenga" } });
  fireEvent.change(document.getElementById("request-delivery"), { target: { value: "2027-01-15" } });
}

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  resetSessionExpiredHandling();
  api.get.mockResolvedValue({
    tailor: {
      id: "t1",
      _id: "t1",
      businessName: "Naina Studio",
      user: { _id: "u1", id: "u1", name: "Naina", profileImage: "" },
      specialization: ["Bridal"],
      serviceTypes: ["Custom tailoring"],
      bio: "Bridal specialist",
      location: "Jaipur",
      rating: 5,
      reviewCount: 1,
      startingPrice: 5000,
      verificationStatus: "VERIFIED",
      portfolioImages: [],
    },
    reviews: [{ _id: "r1", customer: { name: "Priya" }, rating: 5, comment: "Wonderful work", finishedImages: [] }],
  });
  api.post.mockResolvedValue({ message: "ok" });
});

describe("public designer profile route", () => {
  it.each([
    ["anonymous visitor", null],
    ["customer", "CUSTOMER"],
    ["designer", "TAILOR"],
  ])("allows a %s to open /designer/:id with portfolio and reviews", async (label, role) => {
    if (role) setSession(role);
    renderProfile();

    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    expect(screen.getByText("Portfolio")).toBeInTheDocument();
    expect(screen.getByText("Reviews")).toBeInTheDocument();
    expect(screen.getByText("Wonderful work")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/tailors/u1");
  });
});

describe("Create Request gating on the public designer profile", () => {
  it("redirects an anonymous visitor clicking Create Request to login preserving the destination and sends nothing", async () => {
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create Request" }));

    expect(await screen.findByText(/Login Page/)).toHaveTextContent("from=/designer/u1");
    expect(sessionStorage.getItem("authRedirectAfterLogin")).toBe("/designer/u1");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("redirects an anonymous form submission to login and cannot create an authenticated request", async () => {
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    await fillRequestForm();

    fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

    expect(await screen.findByText(/Login Page/)).toHaveTextContent("from=/designer/u1");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("redirects an expired-session submission to login with the session-expired reason and clears state", async () => {
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    localStorage.setItem("authToken", `${encode({ alg: "none" })}.${encode({ sub: "1", exp: now - 60 })}.signature`);
    localStorage.setItem("authUser", JSON.stringify({ id: "1", role: "CUSTOMER", isActive: true }));
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    await fillRequestForm();

    fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

    expect(await screen.findByText(/Login Page/)).toHaveTextContent("reason=session-expired");
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("allows an authenticated customer to submit a request", async () => {
    setSession("CUSTOMER");
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    await fillRequestForm();

    fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/orders",
      expect.objectContaining({ tailorId: "u1", dressType: "Bridal Lehenga", targetDeliveryDate: "2027-01-15" })
    );
  });

  it("does not let a designer create a request from the public profile", async () => {
    setSession("TAILOR");
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create Request" }));

    expect(screen.getByText("Naina Studio")).toBeInTheDocument();
    expect(screen.queryByText(/Login Page/)).not.toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("Message Designer action", () => {
  it("creates/reuses a conversation for a customer and opens it in customer messages", async () => {
    setSession("CUSTOMER");
    api.post.mockResolvedValue({ conversation: { _id: "conv9", id: "conv9" }, created: false });
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Message Designer" }));

    expect(await screen.findByText(/Customer Messages/)).toHaveTextContent("conversationId=conv9");
    expect(api.post).toHaveBeenCalledWith("/conversations", { tailorId: "u1" });
  });

  it("redirects an anonymous visitor to login preserving the profile destination", async () => {
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Message Designer" }));

    expect(await screen.findByText(/Login Page/)).toHaveTextContent("from=/designer/u1");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends a designer to their messages inbox instead of starting a conversation", async () => {
    setSession("TAILOR");
    renderProfile();
    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Message Designer" }));

    expect(await screen.findByText("Designer Messages Inbox")).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});
