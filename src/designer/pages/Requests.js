import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { toImageUrl } from "../../utils/imageAsset";
import "./Requests.css";

const formatDate = (value) => {
  if (!value) return "\u2014";
  const date = new Date(value);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getUrgency = (deadline) => {
  if (!deadline) return { label: "Standard", variant: "standard" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  if (diff < 5) return { label: "Urgent", variant: "urgent" };
  return { label: "Standard", variant: "standard" };
};

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const statusLabels = {
  PENDING: "Pending",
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

export default function Requests() {
  const navigate = useNavigate();
  const { requests, sentRequests, acceptRequest, rejectRequest } = useOutletContext();
  const [previewImage, setPreviewImage] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [quoteValues, setQuoteValues] = useState({});
  const [deliveryDates, setDeliveryDates] = useState({});
  const [rejectMenuOpen, setRejectMenuOpen] = useState({});
  const [activeTab, setActiveTab] = useState("incoming");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const rejectReasons = ["Slot Full", "Material Unavailable", "Timeline Mismatch", "Pricing Not Aligned"];

  const currentRequests = activeTab === "incoming" ? requests : sentRequests;

  const filteredRequests = currentRequests.filter((request) => {
    const matchesStatus = statusFilter === "all" || request.status === statusFilter;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query ||
      request.customer?.toLowerCase().includes(query) ||
      request.design?.toLowerCase().includes(query) ||
      request.id?.toLowerCase().includes(query) ||
      request.location?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const statCounts = {
    total: currentRequests.length,
    pending: currentRequests.filter((r) => r.status === "PENDING").length,
    accepted: currentRequests.filter((r) => r.status === "ACCEPTED").length,
    rejected: currentRequests.filter((r) => r.status === "REJECTED").length,
    completed: currentRequests.filter((r) => r.status === "COMPLETED").length,
  };

  const handleToggleAccordion = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuoteChange = (id, value) => {
    setQuoteValues((prev) => ({ ...prev, [id]: value }));
  };

  const handleDeliveryChange = (id, value) => {
    setDeliveryDates((prev) => ({ ...prev, [id]: value }));
  };

  const toggleRejectMenu = (id) => {
    setRejectMenuOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAccept = async (request) => {
    const quote = quoteValues[request.id];
    const deliveryDate = deliveryDates[request.id] || request.date || getTodayDate();
    try {
      setLoading(true);
      await acceptRequest(request.id, quote, deliveryDate);
      toast.success("Request accepted and moved to active jobs.");
    } catch (error) {
      toast.error(error.message || "Unable to accept request");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (requestId, reason) => {
    setRejectMenuOpen((prev) => ({ ...prev, [requestId]: false }));
    try {
      setLoading(true);
      await rejectRequest(requestId, reason);
      toast.info(`Request rejected: ${reason}`);
    } catch (error) {
      toast.error(error.message || "Unable to reject request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="requests-page">
      <header className="requests-header">
        <div className="requests-header-inner">
          <button className="back-button" onClick={() => navigate("/home")}>
            \u2190 Back
          </button>
          <div>
            <div className="tab-group">
              <button
                type="button"
                className={`tab-button ${activeTab === "incoming" ? "active" : ""}`}
                onClick={() => setActiveTab("incoming")}
              >
                Incoming Requests
              </button>
              <button
                type="button"
                className={`tab-button ${activeTab === "sent" ? "active" : ""}`}
                onClick={() => setActiveTab("sent")}
              >
                Sent Requests
              </button>
            </div>
            <h1 className="requests-title">
              {activeTab === "incoming" ? "Incoming Requests" : "Sent Requests"}
            </h1>
            <p className="requests-subtitle">
              {activeTab === "incoming"
                ? "Review new customer forms and decide which jobs to accept."
                : "Custom stitching requests you sent to other tailors."}
            </p>
          </div>
        </div>
      </header>

      <section className="requests-stats">
        <div className="stat-card">
          <span className="stat-label">Total Requests</span>
          <span className="stat-value">{statCounts.total}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending</span>
          <span className="stat-value">{statCounts.pending}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Accepted</span>
          <span className="stat-value">{statCounts.accepted}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Rejected</span>
          <span className="stat-value">{statCounts.rejected}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delivered</span>
          <span className="stat-value">{statCounts.completed}</span>
        </div>
      </section>

      <section className="requests-controls">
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
            placeholder="Search by customer, design, or request ID"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
      </section>

      {error && (
        <div className="requests-error">
          <p>{error}</p>
          <button className="retry-button" onClick={() => {
            setError(null);
            window.location.reload();
          }}>
            Try Again
          </button>
        </div>
      )}

      <div className="requests-list">
        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading your requests&hellip;</p>
          </div>
        )}

        {!loading && filteredRequests.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">&#128457;</div>
            <h3 className="empty-title">No requests found</h3>
            <p className="empty-description">
              {searchQuery || statusFilter !== "all"
                ? "Try adjusting your search or filters."
                : activeTab === "incoming"
                  ? "No customer requests are pending right now."
                  : "You haven't sent any requests yet."}
            </p>
          </div>
        )}

        {!loading && filteredRequests.map((request) => {
          const urgency = getUrgency(request.date);
          const config = statusColors[request.status || "PENDING"] || statusColors.PENDING;
          const deliveryDate = request.tailorResponse?.estimatedDeliveryDate
            ? new Date(request.tailorResponse.estimatedDeliveryDate).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
            : formatDate(request.date);
          const referenceImageUrl = toImageUrl(request.referenceImage);
          const isIncoming = activeTab === "incoming";

          return (
            <article key={request.id} className="request-card">
              <div className="request-header">
                <div className="request-meta">
                  <div>
                    <p className="request-label">{isIncoming ? "Customer" : "Tailor"}</p>
                    <h2 className="request-name">{request.customer || (isIncoming ? "Customer" : "Tailor")}</h2>
                    {request.location && <p className="request-location">{request.location}</p>}
                  </div>
                  <div className="request-deadline">
                    <span className={`status-badge ${urgency.variant}`}>{urgency.label}</span>
                    <span className="status-badge" style={config}>
                      {statusLabels[request.status || "PENDING"] || request.status}
                    </span>
                    <span className="deadline-label">Required By</span>
                    <span className="date-value">{deliveryDate}</span>
                  </div>
                </div>
              </div>

              <div className="request-grid">
                <div className="request-left">
                  <p className="request-label">Design Details</p>
                  <div className="request-detail-row">
                    <div>
                      <strong>Type:</strong>
                      <div className="static-text">{request.design || "Custom Design"}</div>
                    </div>
                    <div>
                      <strong>Deadline:</strong>
                      <div className="static-text">{formatDate(request.date)}</div>
                    </div>
                    {!!request.budget && (
                      <div>
                        <strong>Budget:</strong>
                        <div className="static-text">{"\u20B9"}{Number(request.budget).toLocaleString("en-IN")}</div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="accordion-toggle"
                    onClick={() => handleToggleAccordion(request.id)}
                  >
                    View Full Measurements &amp; Add-ons
                    <span>{expanded[request.id] ? "\u2212" : "+"}</span>
                  </button>

                  <div className={`accordion-panel ${expanded[request.id] ? "open" : ""}`}>
                    <div className="measurement-list">
                      <p className="request-label">Size Requirements</p>
                      <ul>
                        {(request.sizeRequirements || []).map((item, idx) => (
                          <li key={idx}>
                            <strong>{item.label || "Size"}:</strong> {item.value}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="request-extra">
                      <p className="request-label">Extra Requests</p>
                      {(request.extraRequests || []).length > 0 ? (
                        <ul>
                          {(request.extraRequests || []).map((extra, idx) => (
                            <li key={idx}>{extra}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="placeholder-text">No additional requests.</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="request-right">
                  <div className="request-reference">
                    <p className="request-label">Reference Image</p>
                    {referenceImageUrl ? (
                      <div className="reference-wrap">
                        <button
                          type="button"
                          className="reference-thumb"
                          onClick={() => setPreviewImage(referenceImageUrl)}
                        >
                          <img src={referenceImageUrl} alt={request.design || "Reference"} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        </button>
                      </div>
                    ) : (
                      <div className="reference-placeholder">
                        No reference image provided
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {isIncoming && (
                <div className="tailor-action-panel">
                  <div className="request-quote-panel">
                    <label>
                      Your Price Quote (\u20B9)
                      <input
                        type="number"
                        min="0"
                        value={quoteValues[request.id] || ""}
                        onChange={(event) => handleQuoteChange(request.id, Number(event.target.value))}
                      />
                    </label>
                    <label>
                      Estimated Delivery Date
                      <input
                        type="date"
                        value={deliveryDates[request.id] || ""}
                        min={getTodayDate()}
                        onChange={(event) => handleDeliveryChange(request.id, event.target.value)}
                      />
                    </label>
                  </div>

                  <div className="request-card-actions">
                    <div className="reject-group">
                      <button className="reject-btn" type="button" onClick={() => toggleRejectMenu(request.id)}>
                        Reject
                      </button>
                      {rejectMenuOpen[request.id] && (
                        <div className="reject-menu">
                          {rejectReasons.map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              className="reject-option"
                              onClick={() => handleReject(request.id, reason)}
                            >
                              {reason}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button className="accept-btn" type="button" onClick={() => handleAccept(request)} disabled={loading}>
                      {loading ? "Processing&hellip;" : "Accept"}
                    </button>
                  </div>
                </div>
              )}

              {!isIncoming && (
                <div className="sent-request-actions">
                  <div className="request-card-actions">
                    <p className="request-status">
                      Status: <strong>{statusLabels[request.status || "PENDING"] || request.status}</strong>
                    </p>
                    {request.tailorResponse?.message && (
                      <p className="request-tailor-message">
                        <strong>Tailor&rsquo;s response:</strong> {request.tailorResponse.message}
                      </p>
                    )}
                    {request.tailorResponse?.quotedPrice && (
                      <p className="request-quoted-price">
                        <strong>Quoted price:</strong> \u20B9{request.tailorResponse.quotedPrice}
                      </p>
                    )}
                    {request.tailorResponse?.estimatedDeliveryDate && (
                      <p className="request-estimated-delivery">
                        <strong>Estimated delivery:</strong> {new Date(request.tailorResponse.estimatedDeliveryDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {previewImage && (
        <div className="image-modal" onClick={() => setPreviewImage(null)}>
          <div className="image-modal-inner" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setPreviewImage(null)}>
              \u00d7
            </button>
            <img src={previewImage} alt="Expanded reference" onError={(event) => { event.currentTarget.style.display = "none"; }} />
          </div>
        </div>
      )}
    </div>
  );
}
