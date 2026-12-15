import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import { getStoredUser } from "../../auth/authSession";
import { toImageUrl } from "../../utils/imageAsset";
import "./MyOrders.css";

const orderSteps = [
  "Requested",
  "Accepted",
  "Stitching",
  "Stitched",
  "Out for Delivery",
  "Delivered",
];

const progressByStatus = {
  PENDING: 0,
  ACCEPTED: 1,
  IN_PROGRESS: 2,
  TRIAL_DONE: 3,
  READY_FOR_DELIVERY: 4,
  COMPLETED: 5,
  REJECTED: 0,
};
const nextStatusByStatus = {
  ACCEPTED: "IN_PROGRESS",
  IN_PROGRESS: "TRIAL_DONE",
  TRIAL_DONE: "READY_FOR_DELIVERY",
  READY_FOR_DELIVERY: "COMPLETED",
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const statusLabels = {
  PENDING: "Requested",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In Progress",
  TRIAL_DONE: "Trial Done",
  READY_FOR_DELIVERY: "Ready for Delivery",
  COMPLETED: "Delivered",
  REJECTED: "Rejected",
};

const statusColors = {
  PENDING: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
  ACCEPTED: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
  IN_PROGRESS: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
  TRIAL_DONE: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
  READY_FOR_DELIVERY: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
  COMPLETED: { bg: "rgba(46, 31, 61, 0.08)", border: "rgba(46, 31, 61, 0.16)", text: "#2E1F3D" },
  REJECTED: { bg: "rgba(88, 48, 120, 0.08)", border: "rgba(88, 48, 120, 0.16)", text: "#7E4CC4" },
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [previewUrls, setPreviewUrls] = useState({});
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const authUser = getStoredUser() || {};
  const isTailor = authUser.role === "TAILOR";

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { orders: result } = await api.get("/orders");
      setOrders(result || []);
    } catch (err) {
      setError(err.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => {
        if (url && url.startsWith("blob:")) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [previewUrls]);

  const advanceOrder = async (order) => {
    const status = nextStatusByStatus[order.status];
    if (!status) return;
    try {
      const result = await api.patch(`/orders/${order._id}/status`, { status });
      setOrders((current) => current.map((item) => item._id === order._id ? { ...item, ...result.order } : item));
      toast.success(`Order marked as ${statusLabels[status] || status}`);
    } catch (error) {
      toast.error(error.message || "Unable to update order");
    }
  };

  const validateFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return "Only JPEG, PNG, and WebP images are allowed.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "Image exceeds 8 MB size limit.";
    }
    if (file.size === 0) {
      return "File is empty.";
    }
    return null;
  };

  const handleFileChange = (event, orderId) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const err = validateFile(file);
    if (err) {
      toast.error(err);
      event.target.value = "";
      return;
    }
    const preview = URL.createObjectURL(file);
    setPreviewUrls((prev) => ({ ...prev, [orderId]: preview }));
    setReviewDrafts((current) => ({
      ...current,
      [orderId]: { ...(current[orderId] || {}), file },
    }));
  };

  const submitReview = async (event, order) => {
    event.preventDefault();
    const draft = reviewDrafts[order._id] || { rating: 5, comment: "", file: null };
    try {
      let finishedImages = [];
      if (draft.file) {
        const formData = new FormData();
        formData.append("file", draft.file);
        const uploaded = await api.post("/upload", formData);
        finishedImages = [{
          url: uploaded.url,
          publicId: uploaded.publicId,
          format: uploaded.format,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
        }];
        const preview = previewUrls[order._id];
        if (preview && preview.startsWith("blob:")) {
          URL.revokeObjectURL(preview);
          setPreviewUrls((prev) => { const next = { ...prev }; delete next[order._id]; return next; });
        }
      }
      await api.post("/reviews", { orderId: order._id, rating: Number(draft.rating), comment: draft.comment, finishedImages });
      setOrders((current) => current.map((item) => item._id === order._id ? { ...item, hasReview: true } : item));
      setReviewDrafts((current) => { const next = { ...current }; delete next[order._id]; return next; });
      toast.success("Review submitted");
    } catch (error) {
      toast.error(error.message || "Unable to submit review");
    }
  };

  const getImageUrl = (asset) => toImageUrl(asset);

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query ||
      order.dressType?.toLowerCase().includes(query) ||
      order.customer?.name?.toLowerCase().includes(query) ||
      order.tailor?.name?.toLowerCase().includes(query) ||
      order._id?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const statCounts = {
    pending: orders.filter((o) => o.status === "PENDING").length,
    active: orders.filter((o) => o.status === "ACCEPTED" || o.status === "IN_PROGRESS" || o.status === "TRIAL_DONE" || o.status === "READY_FOR_DELIVERY").length,
    completed: orders.filter((o) => o.status === "COMPLETED").length,
  };

  const getStatusConfig = (status) => statusColors[status] || statusColors.PENDING;

  return (
    <div className="page-content myorders-page">
      <header className="myorders-header">
        <div className="myorders-header-inner">
          <div>
            <h1 className="myorders-title">My Orders</h1>
            <p className="myorders-subtitle">Manage your commissioned designs from request to delivery.</p>
          </div>
        </div>
      </header>

      <section className="myorders-stats">
        <div className="stat-card">
          <span className="stat-label">Total Orders</span>
          <span className="stat-value">{orders.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending</span>
          <span className="stat-value">{statCounts.pending}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">In Progress</span>
          <span className="stat-value">{statCounts.active}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delivered</span>
          <span className="stat-value">{statCounts.completed}</span>
        </div>
      </section>

      <section className="myorders-controls">
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <div className="status-filters">
            <button
              className={`status-chip ${statusFilter === "all" ? "active" : ""}`}
              onClick={() => setStatusFilter("all")}
            >
              All
            </button>
            {Object.entries(statusLabels).map(([key, label]) => (
              <button
                key={key}
                className={`status-chip ${statusFilter === key ? "active" : ""}`}
                onClick={() => setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="search-group">
          <span className="search-icon">&#128269;</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by customer name or order"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
      </section>

      {error && (
        <div className="myorders-error">
          <p>{error}</p>
          <button className="retry-button" onClick={loadOrders}>
            Try Again
          </button>
        </div>
      )}

      <div className="orders-list">
        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading your orders&hellip;</p>
          </div>
        )}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">&#128457;</div>
            <h3 className="empty-title">No orders found</h3>
            <p className="empty-description">
              {searchQuery || statusFilter !== "all"
                ? "Try adjusting your search or filters."
                : "You haven't placed any orders yet."}
            </p>
          </div>
        )}

        {!loading && !error && filteredOrders.map((order) => {
          const otherParty = isTailor ? order.customer : order.tailor;
          const progress = progressByStatus[order.status] ?? 0;
          const referenceImageUrl = order.referenceImages?.[0] ? getImageUrl(order.referenceImages[0]) : "";
          const statusConfig = getStatusConfig(order.status);
          const price = order.tailorResponse?.quotedPrice ? `\u20B9${order.tailorResponse.quotedPrice}` : "Quote pending";
          const deliveryDate = order.targetDeliveryDate ? new Date(order.targetDeliveryDate).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "\u2014";

          return (
            <article key={order._id} className="order-card">
              <div className="order-header">
                <div className="order-meta">
                  <span className="order-id">#{order._id.slice(-6)}</span>
                  <span className="status-badge" style={statusConfig}>
                    {statusLabels[order.status] || order.status}
                  </span>
                </div>
                <div className="order-date">
                  <span className="date-label">Ordered</span>
                  <span className="date-value">{deliveryDate}</span>
                </div>
              </div>

              <div className="order-body">
                <div className="order-image-wrap">
                  {referenceImageUrl ? (
                    <img src={referenceImageUrl} alt={order.dressType || "Design reference"} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  ) : (
                    <div className="image-placeholder">No reference image</div>
                  )}
                </div>

                <div className="order-details">
                  <h3 className="order-title">{order.dressType || "Custom Design"}</h3>
                  <div className="customer-info">
                    <span className="customer-label">{isTailor ? "Customer" : "Designer"}</span>
                    <span className="customer-name">{otherParty?.name || (isTailor ? "Customer" : "Designer")}</span>
                  </div>
                  <div className="order-meta-row">
                    <span className="meta-item">
                      <span className="meta-label">Price</span>
                      <span className="meta-value">{price}</span>
                    </span>
                    <span className="meta-item">
                      <span className="meta-label">Delivery</span>
                      <span className="meta-value">{deliveryDate}</span>
                    </span>
                    {!!order.budget && (
                      <span className="meta-item">
                        <span className="meta-label">Budget</span>
                        <span className="meta-value">{"\u20B9"}{Number(order.budget).toLocaleString("en-IN")}</span>
                      </span>
                    )}
                  </div>
                  {order.measurements && (
                    <span className="meta-item">
                      <span className="meta-label">Measurements</span>
                      <span className="meta-value">{order.measurements}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="order-tracker" style={{ "--completed-width": `${(progress / (orderSteps.length - 1)) * 100}%` }}>
                {orderSteps.map((step, index) => {
                  const complete = index <= progress;
                  return (
                    <div key={step} className="tracker-step">
                      <div className={`tracker-icon ${complete ? "complete" : "pending"}`}>
                        {complete ? "\u2713" : index + 1}
                      </div>
                      <span className="tracker-label">{step}</span>
                    </div>
                  );
                })}
              </div>

              {isTailor && nextStatusByStatus[order.status] && (
                <button type="button" className="advance-button" onClick={() => advanceOrder(order)}>
                  Mark {nextStatusByStatus[order.status].replaceAll("_", " ").toLowerCase()}
                </button>
              )}

              {!isTailor && order.status === "COMPLETED" && !order.hasReview && (
                <form onSubmit={(event) => submitReview(event, order)} className="review-form">
                  <div className="review-header">
                    <span className="review-title">Rate your experience</span>
                    <select className="rating-select" required value={reviewDrafts[order._id]?.rating || 5} onChange={(event) => setReviewDrafts((current) => ({ ...current, [order._id]: { ...current[order._id], rating: event.target.value } }))}>
                      {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                    </select>
                  </div>
                  <textarea
                    className="review-textarea"
                    placeholder="Share your experience with the design&hellip;"
                    value={reviewDrafts[order._id]?.comment || ""}
                    onChange={(event) => setReviewDrafts((current) => ({ ...current, [order._id]: { ...current[order._id], comment: event.target.value } }))}
                  />
                  <div className="review-upload">
                    <label className="upload-label">Finished outfit photo</label>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handleFileChange(event, order._id)} />
                    {previewUrls[order._id] && (
                      <img src={previewUrls[order._id]} alt="" className="review-preview" />
                    )}
                  </div>
                  <button type="submit" className="submit-review-button">Submit Review</button>
                </form>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
