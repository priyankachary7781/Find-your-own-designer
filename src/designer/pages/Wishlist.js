import { useState } from "react";
import "./Wishlist.css";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const initialWishlist = [
  {
    id: 1,
    title: "Heavy Bridal Gown",
    category: "Bridal Inspiration",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    requested: false,
  },
  {
    id: 2,
    title: "Silk Pattern Set",
    category: "Luxury Silk",
    image:
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80",
    requested: false,
  },
  {
    id: 3,
    title: "Elegant Evening Wear",
    category: "Cocktail Ready",
    image:
      "https://images.unsplash.com/photo-1520975921260-f12dd7e8a15e?auto=format&fit=crop&w=900&q=80",
    requested: false,
  },
  {
    id: 4,
    title: "Modern Saree Drape",
    category: "Festive Design",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
    requested: false,
  },
];

export default function Wishlist() {
  const [wishlistItems, setWishlistItems] = useState(initialWishlist);
  const [orders, setOrders] = useState([]);
  const [activeRequestItem, setActiveRequestItem] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [specialNotes, setSpecialNotes] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const orderSteps = [
    "Requested",
    "Accepted",
    "In Progress",
    "Out for Delivery",
    "Delivered",
  ];

  const removeItem = (id) => {
    setWishlistItems((items) => items.filter((item) => item.id !== id));
    setOrders((prev) => prev.filter((order) => order.id !== id));
    if (activeRequestItem?.id === id) {
      setActiveRequestItem(null);
    }
  };

  const openRequestModal = (item) => {
    setActiveRequestItem(item);
    setCustomerName("");
    setDeadlineDate("");
    setSpecialNotes("");
    setRequestSuccess(false);
  };

  const closeRequestModal = () => {
    setActiveRequestItem(null);
    setRequestSuccess(false);
  };

  const submitRequest = () => {
    if (!customerName.trim() || !deadlineDate.trim()) {
      return;
    }

    setWishlistItems((items) =>
      items.map((item) =>
        item.id === activeRequestItem.id ? { ...item, requested: true } : item
      )
    );

    setOrders((prev) => {
      if (prev.some((order) => order.id === activeRequestItem.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          id: activeRequestItem.id,
          title: activeRequestItem.title,
          category: activeRequestItem.category,
          image: activeRequestItem.image,
          progress: 0,
        },
      ];
    });

    setRequestSuccess(true);
  };

  return (
    <div style={{ minHeight: "100vh", background: AURA_BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ marginBottom: 20 }}>
          <h2 className="page-title" style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: AURA_TEXT_DARK }}>
            Wishlist
          </h2>
          <p className="wishlist-subtitle" style={{ margin: "6px 0 0", fontSize: "15px", color: AURA_TEXT_MUTED }}>
            Save your favorite designs and move them into requests when you're ready to turn ideas into custom work.
          </p>
        </div>

        {wishlistItems.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
            {wishlistItems.map((item) => (
              <article key={item.id} style={{
                background: AURA_CARD,
                borderRadius: 20,
                boxShadow: "0 8px 24px rgba(59,22,95,0.08)",
                overflow: "hidden",
                border: `1px solid ${AURA_BORDER}`,
              }}>
                <div style={{ padding: 16 }}>
                  <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 5", borderRadius: 16, overflow: "hidden", background: "#f5f2fa", marginBottom: 12 }}>
                    <img
                      className="wishlist-image"
                      src={item.image}
                      alt={item.title}
                      style={{
                        width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                        display: "block",
                      }}
                    />
                    <button
                      type="button"
                      className="remove-button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      style={{
                        position: "absolute", top: 12, right: 12,
                        width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.5)",
                        border: "none", color: "#fff", fontSize: "18px",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      🗑
                    </button>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span className="card-chip" style={{
                      display: "inline-flex", padding: "4px 10px", borderRadius: 999,
                      background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                    }}>
                      {item.category}
                    </span>
                  </div>
                  <h3 className="card-title" style={{ margin: "0 0 10px 0", fontSize: "16px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                    {item.title}
                  </h3>
                  <div className="card-actions">
                    <button
                      type="button"
                      className={`request-button ${item.requested ? "disabled" : ""}`}
                      onClick={() => openRequestModal(item)}
                      disabled={item.requested}
                      style={{
                        width: "100%", padding: "12px", borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                        background: item.requested ? "#f0e6f7" : "#fff",
                        color: item.requested ? AURA_TEXT_MUTED : AURA_PRIMARY,
                        fontSize: "14px", fontWeight: "700", cursor: item.requested ? "not-allowed" : "pointer",
                        boxSizing: "border-box",
                      }}
                    >
                      {item.requested ? "Request Created" : "Create Request"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{
            textAlign: "center", padding: "60px 20", color: AURA_TEXT_MUTED,
          }}>
            <p style={{ fontSize: "16px", marginBottom: 8 }}>Your wishlist is empty.</p>
            <p style={{ fontSize: "14px", opacity: 0.7 }}>Explore designs to add them here!</p>
          </div>
        )}

        {orders.length > 0 && (
          <section className="orders-section" style={{ marginTop: 32 }}>
            <div className="orders-header" style={{ marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: AURA_TEXT_DARK }}>My Orders</h2>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: AURA_TEXT_MUTED }}>
                Track your requested designs as they move through the workflow.
              </p>
            </div>
            <div className="orders-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {orders.map((order) => (
                <article key={order.id} className="order-card" style={{
                  background: AURA_CARD, borderRadius: 16, border: `1px solid ${AURA_BORDER}`,
                  overflow: "hidden", boxShadow: "0 4px 12px rgba(59,22,95,0.06)",
                }}>
                  <div className="order-card-top" style={{ display: "flex", gap: 12, padding: 14 }}>
                    <div className="order-image-wrap" style={{ width: "100%", aspectRatio: "4 / 5", borderRadius: 12, overflow: "hidden", background: "#f5f2fa", flexShrink: 0 }}>
                      <img src={order.image} alt={order.title} style={{
                        width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                      }} />
                    </div>
                    <div className="order-card-info" style={{ flex: 1, minWidth: 0 }}>
                      <span className="card-chip" style={{
                        display: "inline-flex", padding: "4px 10px", borderRadius: 999,
                        background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                      }}>
                        {order.category}
                      </span>
                      <h3 className="card-title" style={{ margin: "6px 0 0", fontSize: "15px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                        {order.title}
                      </h3>
                    </div>
                  </div>
                  <div className="order-progress" style={{ padding: "0 14px 14px" }}>
                    {orderSteps.map((step, index) => {
                      const isComplete = index <= order.progress;
                      return (
                        <div key={step} className="order-step" style={{
                          display: "flex", alignItems: "center", gap: 6,
                        }}>
                          <div className={`order-step-icon ${isComplete ? "complete" : ""}`} style={{
                            width: 24, height: 24, borderRadius: "50%",
                            background: isComplete ? AURA_PRIMARY : "#e3d8f2",
                            color: "#fff", fontSize: "12px", fontWeight: "700",
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {isComplete ? "✓" : index + 1}
                          </div>
                          <div className="order-step-label" style={{
                            fontSize: "11px", fontWeight: "600", color: isComplete ? AURA_PRIMARY : AURA_TEXT_MUTED,
                          }}>
                            {step}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeRequestItem && (
          <div className="wishlist-modal-overlay" style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 1000,
          }} onClick={closeRequestModal}>
            <div className="wishlist-modal" style={{
              background: "#fff", borderRadius: 20, width: "min(92vw, 460px)",
              maxHeight: "85vh", overflow: "auto", display: "flex", flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
            }} onClick={(e) => e.stopPropagation()}>
              <div className="wishlist-modal-header" style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 12px",
              }}>
                <div>
                  <p className="modal-label" style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>Create Request</p>
                  <h3 className="modal-title" style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: "800", color: AURA_TEXT_DARK }}>{activeRequestItem.title}</h3>
                </div>
                <button
                  type="button"
                  className="wishlist-modal-close"
                  onClick={closeRequestModal}
                  aria-label="Close request modal"
                  style={{
                    width: 32, height: 32, borderRadius: "50%", border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", cursor: "pointer", fontSize: "20px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  ×
                </button>
              </div>

              <div className="wishlist-modal-body" style={{ padding: "0 20px 20px" }}>
                <div className="wishlist-modal-image" style={{
                  position: "relative", width: "100%", aspectRatio: "4 / 5", borderRadius: 16, overflow: "hidden", background: "#f5f2fa", marginBottom: 16,
                }}>
                  <img src={activeRequestItem.image} alt={activeRequestItem.title} style={{
                    width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                  }} />
                </div>

                <div className="wishlist-modal-form">
                  {requestSuccess && (
                    <div className="wishlist-modal-success" style={{
                      padding: "12px 16px", borderRadius: 12, background: "#e8f5e9",
                      color: "#2e7d32", fontSize: "14px", fontWeight: "600", marginBottom: 16,
                    }}>
                      Request created successfully! Track it in My Orders.
                    </div>
                  )}

                  <label className="wishlist-modal-field" style={{
                    display: "flex", flexDirection: "column", gap: 6, marginBottom: 14,
                  }}>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Customer Name</span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter customer name"
                      style={{
                        width: "100%", padding: "10px 14px", height: 44,
                        borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                        background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                        boxSizing: "border-box", outline: "none",
                      }}
                    />
                  </label>

                  <label className="wishlist-modal-field" style={{
                    display: "flex", flexDirection: "column", gap: 6, marginBottom: 14,
                  }}>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Deadline Date</span>
                    <input
                      type="date"
                      value={deadlineDate}
                      onChange={(e) => setDeadlineDate(e.target.value)}
                      style={{
                        width: "100%", padding: "10px 14px", height: 44,
                        borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                        background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                        boxSizing: "border-box", outline: "none",
                      }}
                    />
                  </label>

                  <label className="wishlist-modal-field" style={{
                    display: "flex", flexDirection: "column", gap: 6, marginBottom: 20,
                  }}>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Special Notes</span>
                    <textarea
                      rows="4"
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      placeholder="Add any design instructions or delivery notes"
                      style={{
                        width: "100%", padding: "10px 14px",
                        borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                        background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                        boxSizing: "border-box", outline: "none",
                      }}
                    />
                  </label>

                  <div className="wishlist-modal-buttons" style={{
                    display: "flex", gap: 10,
                  }}>
                    <button
                      type="button"
                      className="request-button"
                      onClick={submitRequest}
                      disabled={requestSuccess}
                      style={{
                        flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${AURA_PRIMARY}`,
                        background: AURA_PRIMARY, color: "#fff",
                        fontSize: "14px", fontWeight: "700", cursor: requestSuccess ? "not-allowed" : "pointer",
                        boxSizing: "border-box",
                      }}
                    >
                      {requestSuccess ? "Submitted" : "Submit"}
                    </button>
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={closeRequestModal}
                      style={{
                        flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                        background: "#fff", color: AURA_TEXT_DARK,
                        fontSize: "14px", fontWeight: "700", cursor: "pointer",
                        boxSizing: "border-box",
                      }}
                    >
                      {requestSuccess ? "Close" : "Cancel"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
