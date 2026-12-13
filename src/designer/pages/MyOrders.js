import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl, normalizeImageArray } from "../../utils/imageAsset";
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

export default function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [previewUrls, setPreviewUrls] = useState({});
  const isTailor = JSON.parse(localStorage.getItem("authUser") || "{}").role === "TAILOR";

  useEffect(() => {
    let active = true;
    api.get("/orders")
      .then(({ orders: result }) => { if (active) setOrders(result || []); })
      .catch((error) => toast.error(error.message || "Unable to load orders"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => {
        if (url && url.startsWith("blob:")) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, []);

  const advanceOrder = async (order) => {
    const status = nextStatusByStatus[order.status];
    if (!status) return;
    try {
      const result = await api.patch(`/orders/${order._id}/status`, { status });
      setOrders((current) => current.map((item) => item._id === order._id ? { ...item, ...result.order } : item));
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
    const error = validateFile(file);
    if (error) {
      toast.error(error);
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

  const getImageUrl = (asset) => {
    if (typeof asset === "object" && asset && asset.url) return asset.url;
    if (typeof asset === "string") return asset;
    return "";
  };

  return (
    <div className="page-content myorders-page">
      <div className="myorders-topbar">
        <button className="back-button" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <div>
          <h2>My Orders</h2>
          <p>Track your requested designs as they move through every stage.</p>
        </div>
      </div>

      <div className="orders-grid">
        {loading && <p>Loading orders...</p>}
        {!loading && orders.length === 0 && <p>No orders yet.</p>}
        {orders.map((order) => {
          const otherParty = isTailor ? order.customer : order.tailor;
          const progress = progressByStatus[order.status] ?? 0;
          const referenceImageUrl = order.referenceImages?.[0] ? getImageUrl(order.referenceImages[0]) : "";
          return (
          <article key={order._id} className="order-card">
            <div className="order-card-row">
              <div className="order-image-wrap">
                {referenceImageUrl && <img src={referenceImageUrl} alt={order.dressType} />}
              </div>
              <div className="order-details">
                <span className="card-chip">{otherParty?.name || (isTailor ? "Customer" : "Tailor")}</span>
                <h3 className="card-title">{order.dressType}</h3>
                <p className="order-price">{order.tailorResponse?.quotedPrice ? `₹${order.tailorResponse.quotedPrice}` : order.status.replaceAll("_", " ")}</p>
                <p>{order.targetDeliveryDate ? new Date(order.targetDeliveryDate).toLocaleDateString() : ""}</p>
              </div>
            </div>

            <div className="order-tracker" style={{ "--completed-width": `${(progress / (orderSteps.length - 1)) * 100}%` }}>
              {orderSteps.map((step, index) => {
                const complete = index <= progress;
                return (
                  <div key={step} className="tracker-step">
                    <div className={`tracker-icon ${complete ? "complete" : "pending"}`}>
                      {complete ? "✓" : index + 1}
                    </div>
                    <span className="tracker-label">{step}</span>
                  </div>
                );
              })}
            </div>
            {isTailor && nextStatusByStatus[order.status] && (
              <button type="button" onClick={() => advanceOrder(order)}>
                Mark {nextStatusByStatus[order.status].replaceAll("_", " ")}
              </button>
            )}
            {!isTailor && order.status === "COMPLETED" && !order.hasReview && (
              <form onSubmit={(event) => submitReview(event, order)} style={{ display: "grid", gap: 8, marginTop: 12 }}>
                <label>Rating <select required value={reviewDrafts[order._id]?.rating || 5} onChange={(event) => setReviewDrafts((current) => ({ ...current, [order._id]: { ...current[order._id], rating: event.target.value } }))}>
                  {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                </select></label>
                <textarea placeholder="Share your experience" value={reviewDrafts[order._id]?.comment || ""} onChange={(event) => setReviewDrafts((current) => ({ ...current, [order._id]: { ...current[order._id], comment: event.target.value } }))} />
                <label>Finished outfit photo <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handleFileChange(event, order._id)} /></label>
                {previewUrls[order._id] && (
                  <img src={previewUrls[order._id]} alt="Selected photo preview" style={{
                    width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 12,
                    marginTop: 8, border: `1px solid ${"#e3d8f2"}`,
                  }} />
                )}
                <button type="submit">Submit review</button>
              </form>
            )}
          </article>
          );})}
      </div>
    </div>
  );
}
