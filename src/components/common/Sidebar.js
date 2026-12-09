import { NavLink } from "react-router-dom";
import "./common.css";

export default function Sidebar({ items, isOpen, onToggle, activityMap = {} }) {
  return (
    <aside className="dashboard-sidebar" style={{ width: isOpen ? 220 : 60 }}>
      <button className="dashboard-sidebar-toggle" type="button" onClick={onToggle} aria-label="Toggle sidebar">
        <span className="dashboard-sidebar-bar"></span>
        <span className="dashboard-sidebar-bar"></span>
        <span className="dashboard-sidebar-bar"></span>
      </button>

      <nav className="dashboard-menu-list" aria-label="Dashboard navigation">
        {items.map((item) => {
          const activityCount = activityMap[item.name] || 0;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.exact}
              className={({ isActive }) =>
                isActive ? "dashboard-nav-link active" : "dashboard-nav-link"
              }
            >
              <span
                className="dashboard-nav-label"
                style={{ display: isOpen ? "inline" : "none" }}
              >
                {item.label || item.name}
              </span>
              <span className="dashboard-nav-icon-wrap">
                <img src={item.icon} alt="" className="dashboard-nav-icon" />
                {activityCount > 0 && (
                  <span className="dashboard-nav-counter">{activityCount}</span>
                )}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
