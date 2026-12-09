import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import "./common.css";

export default function DashboardLayout({ items, isOpen, onToggle, activityMap, outletContext }) {
  return (
    <div className="dashboard-shell">
      <Sidebar items={items} isOpen={isOpen} onToggle={onToggle} activityMap={activityMap} />
      <div className="dashboard-content" style={{ marginLeft: isOpen ? 220 : 60 }}>
        <Header />
        <main className="dashboard-main">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}
