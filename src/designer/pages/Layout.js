import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl } from "../../utils/imageAsset";
import { DashboardLayout } from "../../components/common";
import homeIcon from "../../assets/home.png";
import wishlistIcon from "../../assets/wishlist.png";
import messagesIcon from "../../assets/messages.png";
import ordersIcon from "../../assets/orders.png";
import profileIcon from "../../assets/profile.png";
import calendarIcon from "../../assets/calendar.jpeg";

const navItems = [
  { name: "Home", path: "/home", icon: homeIcon, label: "Home" },
  { name: "Wishlist", path: "/wishlist", icon: wishlistIcon, label: "Wishlist" },
  { name: "Smart Calendar", path: "/smart-calendar", icon: calendarIcon, label: "Calendar" },
  { name: "Messages", path: "/messages", icon: messagesIcon, label: "Messages" },
  { name: "Profile", path: "/profile", icon: profileIcon, label: "Profile" },
  { name: "My Orders", path: "/my-orders", icon: ordersIcon, label: "My Orders" },
  { name: "Requests", path: "/requests", icon: messagesIcon, label: "Requests" },
];

export default function Layout() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);

  const notifications = orders
    .filter((order) => order.status === "PENDING" && order.direction === "incoming")
    .map((order) => ({
      ...order,
      id: order._id,
      customer: order.customer?.name || "Customer",
      location: order.customer?.location || "",
      design: order.dressType,
      date: order.targetDeliveryDate,
      sizeRequirements: order.measurements ? [{ label: "Measurements", value: order.measurements }] : [],
      extraRequests: [order.description, order.fabricDetails].filter(Boolean),
      referenceImage: toImageUrl(order.referenceImages?.[0]),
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
      sizeRequirements: order.measurements ? [{ label: "Measurements", value: order.measurements }] : [],
      extraRequests: [order.description, order.fabricDetails].filter(Boolean),
      referenceImage: toImageUrl(order.referenceImages?.[0]),
    }));

  const acceptedJobs = orders.filter((order) => !["PENDING", "REJECTED", "COMPLETED"].includes(order.status));

  const loadOrders = async () => {
    try {
      const result = await api.get("/orders");
      setOrders(result.orders || []);
    } catch (error) {
      toast.error(error.message || "Unable to load requests");
    }
  };

  const loadUser = async () => {
    try {
      const result = await api.get("/profile/me");
      setUser(result.user);
    } catch (error) {
      // User not authenticated
    }
  };

  useEffect(() => {
    loadOrders();
    loadUser();
  }, []);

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
      items={navItems}
      outletContext={{
        user,
        activityMap: { Messages: notifications.length, Profile: acceptedJobs.length },
        requests: notifications,
        sentRequests,
        acceptRequest,
        rejectRequest,
        acceptedJobs,
      }}
    />
  );
}
