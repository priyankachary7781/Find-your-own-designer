import { useEffect, useState } from "react";
import api from "../../services/api";
import { DashboardLayout } from "../../components/common";
import homeIcon from "../../assets/home.png";
import wishlistIcon from "../../assets/wishlist.png";
import messagesIcon from "../../assets/messages.png";
import ordersIcon from "../../assets/orders.png";
import profileIcon from "../../assets/profile.png";

const navItems = [
  { name: "Home", path: "/customer/home", icon: homeIcon, label: "Home" },
  { name: "Wishlist", path: "/customer/wishlist", icon: wishlistIcon, label: "Wishlist" },
  { name: "Messages", path: "/customer/messages", icon: messagesIcon, label: "Messages" },
  { name: "My Orders", path: "/customer/orders", icon: ordersIcon, label: "My Orders" },
  { name: "Profile", path: "/customer/profile", icon: profileIcon, label: "Profile" },
];

export default function CustomerLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const result = await api.get("/profile/me");
        setUser(result.user);
      } catch (error) {
        // User not authenticated
      }
    };
    loadUser();
  }, []);

  return (
    <DashboardLayout
      items={navItems}
      outletContext={{ user, activityMap: { Messages: 2 } }}
    />
  );
}