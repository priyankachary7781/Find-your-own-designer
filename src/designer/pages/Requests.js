import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import "./Requests.css";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const formatDate = (value) => {
  const date = new Date(value);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const estimatePrice = (design) => {
  const lower = design.toLowerCase();
  if (lower.includes("bridal") || lower.includes("gown") || lower.includes("lehenga") || lower.includes("saree")) {
    return 22000;
  }
  if (lower.includes("silk") || lower.includes("suit") || lower.includes("evening") || lower.includes("fusion")) {
    return 16000;
  }
  return 12000;
};

const getUrgency = (deadline) => {
  const today = new Date();
  const target = new Date(deadline);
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

export default function Requests() {
  const navigate = useNavigate();
  const { requests, sentRequests, acceptRequest, rejectRequest, acceptedJobs } = useOutletContext();
  const [previewImage, setPreviewImage] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [quoteValues, setQuoteValues] = useState({});
  const [deliveryDates, setDeliveryDates] = useState({});
  const [rejectMenuOpen, setRejectMenuOpen] = useState({});
  const [activeTab, setActiveTab] = useState("incoming");

  const incomingContent = (
    <div>
      {requests.length === 0 ? (
        <div className="requests-empty">
          <p>No customer requests are pending right now.</p>
          <span>Check back later or use the Home feed to add new requests.</span>
        </div>
      ) : (
        <div className="requests-list">
          {requests.map((request) => {
            const urgency = getUrgency(request.date);
            const defaultQuote = quoteValues[request.id] || estimatePrice(request.design);
            const defaultDelivery = deliveryDates[request.id] || request.date || getTodayDate();
            return (
              <article key={request.id} className="request-card">
                <div className="request-card-top">
                  <div>
                    <p className="request-label">Customer</p>
                    <h2>{request.customer}</h2>
                    <p className="request-location">{request.location}</p>
                  </div>
                  <div className="request-deadline">
                    <span className={`status-badge ${urgency.variant}`}>{urgency.label}</span>
                    <span className="deadline-label">Required By</span>
                    <strong>{formatDate(request.date)}</strong>
                  </div>
                </div>

                <div className="request-grid">
                  <div className="request-left">
                    <p className="request-label">Order Details</p>
                    <div className="request-detail-row">
                      <div>
                        <strong>Type:</strong>
                        <div className="static-text">{request.design}</div>
                      </div>
                      <div>
                        <strong>Deadline:</strong>
                        <div className="static-text">{formatDate(request.date)}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="accordion-toggle"
                      onClick={() => handleToggleAccordion(request.id)}
                    >
                      View Full Measurements & Add-ons
                      <span>{expanded[request.id] ? "−" : "+"}</span>
                    </button>

                    <div className={`accordion-panel ${expanded[request.id] ? "open" : ""}`}>
                      <div className="measurement-list">
                        <p className="request-label">Size Requirements</p>
                        <ul>
                          {request.sizeRequirements.map((item) => (
                            <li key={item.label}>
                              <strong>{item.label}:</strong> {item.value}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="request-extra">
                        <p className="request-label">Extra Requests</p>
                        {request.extraRequests && request.extraRequests.length > 0 ? (
                          <ul>
                            {request.extraRequests.map((extra) => (
                              <li key={extra}>{extra}</li>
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
                      {request.referenceImage ? (
                        <div className="reference-wrap">
                          <button
                            type="button"
                            className="reference-thumb"
                            onClick={() => setPreviewImage(request.referenceImage)}
                          >
                            <img src={request.referenceImage} alt="Reference" />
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

                <div className="tailor-action-panel">
                  <div className="request-quote-panel">
                    <label>
                      Your Price Quote (₹)
                      <input
                        type="number"
                        min="0"
                        value={quoteValues[request.id] ?? defaultQuote}
                        onChange={(event) => handleQuoteChange(request.id, Number(event.target.value))}
                      />
                    </label>
                    <label>
                      Estimated Delivery Date
                      <input
                        type="date"
                        value={deliveryDates[request.id] ?? defaultDelivery}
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
                    <button className="accept-btn" type="button" onClick={() => handleAccept(request)}>
                      Accept
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  const sentContent = (
    <div>
      {sentRequests.length === 0 ? (
        <div className="requests-empty">
          <p>No sent requests yet.</p>
          <span>View another designer's profile and request custom stitching to see it here.</span>
        </div>
      ) : (
        <div className="requests-list">
          {sentRequests.map((request) => {
            return (
              <article key={request.id} className="request-card">
                <div className="request-card-top">
                  <div>
                    <p className="request-label">Tailor</p>
                    <h2>{request.customer}</h2>
                    <p className="request-location">{request.location}</p>
                  </div>
                  <div className="request-deadline">
                    <span className="status-badge standard">{request.status.replaceAll("_", " ").toLowerCase()}</span>
                    <span className="deadline-label">Required By</span>
                    <strong>{formatDate(request.date)}</strong>
                  </div>
                </div>
                <div className="request-grid">
                  <div className="request-left">
                    <p className="request-label">Order Details</p>
                    <div className="request-detail-row">
                      <div>
                        <strong>Type:</strong>
                        <div className="static-text">{request.design}</div>
                      </div>
                      <div>
                        <strong>Deadline:</strong>
                        <div className="static-text">{formatDate(request.date)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="request-right">
                    <div className="request-reference">
                      <p className="request-label">Reference Image</p>
                      {request.referenceImage ? (
                        <div className="reference-wrap">
                          <button
                            type="button"
                            className="reference-thumb"
                            onClick={() => setPreviewImage(request.referenceImage)}
                          >
                            <img src={request.referenceImage} alt="Reference" />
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
                <div className="sent-request-actions">
                  <div className="request-card-actions">
                    <p className="request-status">
                      Status: <strong>{request.status.replaceAll("_", " ").toLowerCase()}</strong>
                    </p>
                    {request.tailorResponse?.message && (
                      <p className="request-tailor-message">
                        <strong>Tailor's response:</strong> {request.tailorResponse.message}
                      </p>
                    )}
                    {request.tailorResponse?.quotedPrice && (
                      <p className="request-quoted-price">
                        <strong>Quoted price:</strong> ₹{request.tailorResponse.quotedPrice}
                      </p>
                    )}
                    {request.tailorResponse?.estimatedDeliveryDate && (
                      <p className="request-estimated-delivery">
                        <strong>Estimated delivery:</strong> {new Date(request.tailorResponse.estimatedDeliveryDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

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

  const rejectReasons = ["Slot Full", "Material Unavailable", "Timeline Mismatch", "Pricing Not Aligned"];

  const handleAccept = (request) => {
    const quote = quoteValues[request.id] || estimatePrice(request.design);
    const deliveryDate = deliveryDates[request.id] || request.date || getTodayDate();
    acceptRequest(request.id, quote, deliveryDate, request);
  };

  const handleReject = (requestId, reason) => {
    setRejectMenuOpen((prev) => ({ ...prev, [requestId]: false }));
    rejectRequest(requestId, reason);
  };

  return (
    <div className="requests-page">
      <div className="requests-header">
        <button className="back-button" onClick={() => navigate("/home")}>
          ← Back
        </button>
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
            <button
              type="button"
              onClick={() => setActiveTab("incoming")}
              style={{
                padding: "8px 14px", borderRadius: 8,
                border: `1px solid ${activeTab === "incoming" ? AURA_PRIMARY : AURA_BORDER}`,
                background: activeTab === "incoming" ? AURA_PRIMARY : "#fff",
                color: activeTab === "incoming" ? "#fff" : AURA_TEXT_DARK,
                fontSize: "13px", fontWeight: "700", cursor: "pointer", boxSizing: "border-box",
              }}
            >
              Incoming Requests
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sent")}
              style={{
                padding: "8px 14px", borderRadius: 8,
                border: `1px solid ${activeTab === "sent" ? AURA_PRIMARY : AURA_BORDER}`,
                background: activeTab === "sent" ? AURA_PRIMARY : "#fff",
                color: activeTab === "sent" ? "#fff" : AURA_TEXT_DARK,
                fontSize: "13px", fontWeight: "700", cursor: "pointer", boxSizing: "border-box",
              }}
            >
              Sent Requests
            </button>
          </div>
          <h1 style={{ margin: "0 0 4px" }}>
            {activeTab === "incoming" ? "Incoming Requests" : "Sent Requests"}
          </h1>
          <p className="requests-subtitle">
            {activeTab === "incoming"
              ? "Review new customer forms and decide which jobs to accept."
              : "Custom stitching requests you sent to other tailors."}
          </p>
        </div>
      </div>

      <div className="requests-page-title">
        <h2>
          {acceptedJobs.length} active job{acceptedJobs.length === 1 ? "" : "s"}
        </h2>
        <p>Customer requests ready for review</p>
      </div>

      {activeTab === "incoming" ? incomingContent : sentContent}

      {previewImage && (
        <div className="image-modal" onClick={() => setPreviewImage(null)}>
          <div className="image-modal-inner" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setPreviewImage(null)}>
              ×
            </button>
            <img src={previewImage} alt="Expanded reference" />
          </div>
        </div>
      )}
    </div>
  );
}
