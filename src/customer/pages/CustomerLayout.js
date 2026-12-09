import { useState } from "react";
import { DashboardLayout } from "../../components/common";
import "./CustomerLayout.css";
import homeIcon from "../../assets/home.png";
import wishlistIcon from "../../assets/wishlist.png";
import messagesIcon from "../../assets/messages.png";
import ordersIcon from "../../assets/orders.png";
import profileIcon from "../../assets/profile.png";

const navItems = [
  { name: "Home", path: "/customer/home", icon: homeIcon, exact: true },
  { name: "Wishlist", path: "/customer/wishlist", icon: wishlistIcon, exact: false },
  { name: "Messages", path: "/customer/messages", icon: messagesIcon, exact: false },
  { name: "My Orders", path: "/customer/orders", icon: ordersIcon, exact: false },
  { name: "Profile", path: "/customer/profile", icon: profileIcon, exact: false },
];

export default function CustomerLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <DashboardLayout
      items={navItems}
      isOpen={isSidebarOpen}
      onToggle={() => setIsSidebarOpen((prev) => !prev)}
      activityMap={{ Messages: 2 }}
    />
  );
}
