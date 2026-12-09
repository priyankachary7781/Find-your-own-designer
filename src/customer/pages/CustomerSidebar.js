import { NavLink } from "react-router-dom";
import "./CustomerSidebar.css";
import homeIcon from "../../assets/home.png";
import wishlistIcon from "../../assets/wishlist.png";
import messagesIcon from "../../assets/messages.png";
import ordersIcon from "../../assets/orders.png";
import profileIcon from "../../assets/profile.png";

const navItems = [
  { name: "Home", label: "Home", path: "/customer/home", icon: homeIcon },
  { name: "Wishlist", label: "Wishlist", path: "/customer/wishlist", icon: wishlistIcon },
  { name: "Messages", label: "Messages", path: "/customer/messages", icon: messagesIcon },
  { name: "My Orders", label: "My Orders", path: "/customer/orders", icon: ordersIcon },
  { name: "Profile", label: "Profile", path: "/customer/profile", icon: profileIcon },
];

export default function CustomerSidebar({ isSidebarOpen, onToggle, messageCount = 2 }) {
  const sidebarWidth = isSidebarOpen ? 220 : 60;

  return (
    <aside className="customer-sidebar" style={{ width: sidebarWidth }}>
      <div className="customer-sidebar-toggle" onClick={onToggle}>
        <span className="customer-sidebar-bar"></span>
        <span className="customer-sidebar-bar"></span>
        <span className="customer-sidebar-bar"></span>
      </div>

      <div className="customer-menu-list">
        {navItems.map((item) => {
          const activityCount = item.name === "Messages" ? messageCount : 0;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/customer/home"}
              className={({ isActive }) =>
                isActive ? "customer-nav-link active" : "customer-nav-link"
              }
            >
              <span
                className="customer-nav-label"
                style={{ display: isSidebarOpen ? "inline" : "none" }}
              >
                {item.label}
              </span>
              <span className="customer-nav-icon-wrap">
                <img src={item.icon} alt={item.name} className="customer-nav-icon" />
                {activityCount > 0 && (
                  <span className="customer-nav-counter">{activityCount}</span>
                )}
              </span>
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
}
