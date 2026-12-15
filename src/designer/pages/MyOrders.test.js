import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MyOrders from "./MyOrders";
import api from "../../services/api";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const orderFixture = {
  _id: "order123456",
  dressType: "Bridal Lehenga",
  status: "PENDING",
  budget: 15000,
  targetDeliveryDate: "2027-02-01",
  customer: { name: "Casey Customer" },
  tailor: { name: "Dana Designer" },
  referenceImages: [{ url: "https://example.com/ref.jpg", publicId: "ref1" }],
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem("authUser", JSON.stringify({ id: "me1", role: "CUSTOMER", name: "Casey" }));
});

describe("MyOrders loading states", () => {
  it("clears the loading state and shows orders after a successful load", async () => {
    api.get.mockResolvedValue({ orders: [orderFixture] });
    render(<MyOrders />);

    expect(await screen.findByText("Bridal Lehenga")).toBeInTheDocument();
    expect(screen.queryByText(/Loading your orders/)).not.toBeInTheDocument();
    expect(screen.getByText("Dana Designer")).toBeInTheDocument();
  });

  it("shows the empty state instead of spinning when there are no orders", async () => {
    api.get.mockResolvedValue({ orders: [] });
    render(<MyOrders />);

    expect(await screen.findByText("No orders found")).toBeInTheDocument();
    expect(screen.queryByText(/Loading your orders/)).not.toBeInTheDocument();
  });

  it("shows an error state on failure and recovers via Try Again", async () => {
    api.get
      .mockRejectedValueOnce(new Error("Backend unavailable"))
      .mockResolvedValue({ orders: [orderFixture] });
    render(<MyOrders />);

    expect(await screen.findByText("Backend unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/Loading your orders/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));

    expect(await screen.findByText("Bridal Lehenga")).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });
});
