import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./Layout.css";
import { DashboardLayout } from "../../components/common";

import homeIcon from "../../assets/home.jpeg";
import messageIcon from "../../assets/message.png";
import wishlistIcon from "../../assets/wishlist.jpeg";
import calendarIcon from "../../assets/calendar.jpeg";
import profileIcon from "../../assets/profile.png";

const navItems = [
  { name: "Home", path: "/home", icon: homeIcon },
  { name: "Wishlist", path: "/wishlist", icon: wishlistIcon },
  { name: "Smart Calendar", path: "/smart-calendar", icon: calendarIcon },
  { name: "Messages", path: "/messages", icon: messageIcon },
  { name: "Profile", path: "/profile", icon: profileIcon },
];

export default function Layout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [orders, setOrders] = useState([]);
  const notifications = orders
    .filter((order) => order.status === "PENDING" && order.direction === "incoming")
    .map((order) => ({
      ...order,
      id: order._id,
      customer: order.customer?.name || "Customer",
      location: order.customer?.location || "",
      design: order.dressType,
      date: order.targetDeliveryDate,
      sizeRequirements: [],
      extraRequests: [order.description, order.fabricDetails].filter(Boolean),
      referenceImage: order.referenceImages?.[0],
    }));

  const sentRequests = orders
    .filter((order) => order.direction === "sent")
    .map((order) => ({
      ...order,
      id: order._id,
      customer: order.tailor?.name || "Designer",
      location: order.tailor?.location || "",
      design: order.dressType,
      date: order.targetDeliveryDate,
      sizeRequirements: [],
      extraRequests: [order.description, order.fabricDetails].filter(Boolean),
      referenceImage: order.referenceImages?.[0],
    }));

  const acceptedJobs = orders.filter((order) => !["PENDING", "REJECTED", "COMPLETED"].includes(order.status));
  const sidebarWidth = sidebarOpen ? 220 : 60;
  const headerHeight = 72;

  const loadOrders = async () => {
    try {
      const result = await api.get("/orders");
      setOrders(result.orders || []);
    } catch (error) {
      toast.error(error.message || "Unable to load requests");
    }
  };

  useEffect(() => { loadOrders(); }, []);

  const acceptRequest = async (id, quote, deliveryDate) => {
    try {
      await api.patch(`/orders/${id}/status`, {
        status: "ACCEPTED",
        quotedPrice: quote,
        estimatedDeliveryDate: deliveryDate,
      });
      await loadOrders();
      toast.success("Request accepted and moved to active jobs.");
    } catch (error) {
      toast.error(error.message || "Unable to accept request");
    }
  };

  const rejectRequest = async (id, reason) => {
    try {
      await api.patch(`/orders/${id}/status`, { status: "REJECTED", message: reason });
      await loadOrders();
      toast.info(`Request rejected: ${reason}`);
    } catch (error) {
      toast.error(error.message || "Unable to reject request");
    }
  };

  return (
    <DashboardLayout
      items={navItems.map((item) => ({ ...item, exact: item.path === "/home" }))}
      isOpen={sidebarOpen}
      onToggle={() => setSidebarOpen((prev) => !prev)}
      activityMap={{ Messages: notifications.length, Profile: acceptedJobs.length }}
      outletContext={{
        requests: notifications,
        sentRequests,
        acceptRequest,
        rejectRequest,
        acceptedJobs,
      }}
    />
  );
}
