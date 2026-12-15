import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl } from "../../utils/imageAsset";
import { Button, Card, Avatar, Badge } from "../../components/ui";
import "./Home.css";

const statCards = [
  { label: "Total Orders", value: "0", variant: "primary", icon: "📦" },
  { label: "Pending Requests", value: "0", variant: "warning", icon: "⏳" },
  { label: "Completed Orders", value: "0", variant: "success", icon: "✓" },
  { label: "Portfolio Items", value: "0", variant: "info", icon: "🖼" },
];

const quickActions = [
  { label: "View Requests", path: "/requests", icon: "📨" },
  { label: "My Orders", path: "/my-orders", icon: "📋" },
  { label: "Edit Profile", path: "/edit-profile", icon: "✏️" },
  { label: "Smart Calendar", path: "/smart-calendar", icon: "📅" },
];

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [portfolioImages, setPortfolioImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [profileRes, ordersRes] = await Promise.all([
          api.get("/profile/me"),
          api.get("/orders"),
        ]);
        if (!active) return;
        setUser(profileRes.user);
        setOrders(ordersRes.orders || []);
        const tailorProfile = profileRes.tailorProfile || {};
        setPortfolioImages(tailorProfile.portfolioImages || []);
      } catch (error) {
        toast.error(error.message || "Unable to load dashboard");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, []);

  const pendingCount = orders.filter((o) => o.status === "PENDING" && o.direction === "incoming").length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
  const recentActivity = orders
    .sort((a, b) => new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || b.updatedAt || 0))
    .slice(0, 5);

  if (loading) {
    return (
      <div className="designer-home">
        <div className="loading-state"><div className="loading-state__spinner" /></div>
      </div>
    );
  }

  return (
    <div className="designer-home">
      <div className="home-hero">
        <div className="home-hero-content">
          <div className="home-welcome">
            <h1 className="home-title">Welcome back, {user?.name || "Designer"}</h1>
            <p className="home-subtitle">Here's what's happening in your studio today.</p>
          </div>
          <div className="home-avatar">
            <Avatar src={toImageUrl(user?.profileImage)} name={user?.name || "Designer"} size="lg" status="online" />
          </div>
        </div>
      </div>

      <div className="home-stats">
        {statCards.map((stat, i) => (
          <Card key={i} variant="elevated" padding="md" className="stat-card">
            <div className="stat-card-body">
              <div className="stat-card-icon">{stat.icon}</div>
              <div className="stat-card-values">
                <span className="stat-card-value">{stat.value}</span>
                <span className="stat-card-label">{stat.label}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="home-content-grid">
        <section className="home-section home-section-recent">
          <div className="section-header">
            <h2 className="section-title">Recent Activity</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/requests")}>
              View all requests
            </Button>
          </div>
          <div className="activity-list">
            {recentActivity.length > 0 ? (
              recentActivity.map((order) => (
                <article key={order._id} className="activity-item">
                  <div className="activity-avatar">
                    {order.customer?.name?.charAt(0) || "C"}
                  </div>
                  <div className="activity-body">
                    <div className="activity-meta">
                      <span className="activity-customer">{order.customer?.name || "Customer"}</span>
                      <span className="activity-time">{new Date(order.createdAt || order.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <div className="activity-action">{order.dressType} &mdash; {order.status.replace(/_/g, " ").toLowerCase()}</div>
                  </div>
                  <Badge variant={order.status === "PENDING" ? "warning" : order.status === "COMPLETED" ? "success" : "default"}>
                    {order.status.replace(/_/g, " ").toLowerCase()}
                  </Badge>
                </article>
              ))
            ) : (
              <div className="activity-empty">
                <p>No recent activity.</p>
              </div>
            )}
          </div>
        </section>

        <section className="home-section home-section-quick-actions">
          <div className="section-header">
            <h2 className="section-title">Quick Actions</h2>
          </div>
          <div className="quick-actions-grid">
            {quickActions.map((action) => (
              <button
                key={action.label}
                type="button"
                className="quick-action-btn"
                onClick={() => navigate(action.path)}
              >
                <span className="quick-action-icon">{action.icon}</span>
                <span className="quick-action-label">{action.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="home-section home-section-portfolio">
          <div className="section-header">
            <h2 className="section-title">Portfolio Highlights</h2>
            <Button variant="primary" size="sm" onClick={() => navigate("/profile")}>
              Manage Portfolio
            </Button>
          </div>
          <div className="portfolio-grid">
            {portfolioImages.slice(0, 4).map((img, i) => (
              <div key={i} className="portfolio-item">
                <img src={toImageUrl(img)} alt={`Portfolio item ${i + 1}`} className="portfolio-image" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                <div className="portfolio-overlay">View</div>
              </div>
            ))}
            {portfolioImages.length === 0 && (
              <div className="portfolio-empty">
                <p>No portfolio items yet.</p>
                <Button variant="primary" size="sm" onClick={() => navigate("/profile")}>
                  Add your first design
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
