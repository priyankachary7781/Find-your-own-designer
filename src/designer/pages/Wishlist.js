import { useState, useEffect } from "react";
import "./Wishlist.css";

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

const orderSteps = [
  "Requested",
  "Accepted",
  "In Progress",
  "Out for Delivery",
  "Delivered",
];

const REMOVED_KEY = "aura_designer_wishlist_removed";

const loadRemovedIds = () => {
  try {
    const raw = window.localStorage.getItem(REMOVED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveRemovedIds = (ids) => {
  try {
    window.localStorage.setItem(REMOVED_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable; persistence disabled silently
  }
};

export default function Wishlist() {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeRequestItem, setActiveRequestItem] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [specialNotes, setSpecialNotes] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const removedIds = loadRemovedIds();
    const filtered = initialWishlist.filter((item) => !removedIds.includes(item.id));
    setWishlistItems(filtered);
    setLoading(false);
  }, []);

  const removeItem = (id) => {
    setWishlistItems((items) => items.filter((item) => item.id !== id));
    setOrders((prev) => prev.filter((order) => order.id !== id));
    const removedIds = loadRemovedIds();
    if (!removedIds.includes(id)) {
      saveRemovedIds([...removedIds, id]);
    }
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

  const itemCount = wishlistItems.length;

  return (
    <div className="wishlist-page">
      <header className="wishlist-header">
        <div className="wishlist-header-inner">
          <h1 className="wishlist-title">Wishlist</h1>
          <p className="wishlist-subtitle">
            Save your favorite designs and move them into requests when you&rsquo;re ready to turn ideas into custom work.
          </p>
        </div>
      </header>

      {error && (
        <div className="wishlist-error">
          <p>{error}</p>
          <button className="retry-button" onClick={() => {
            setError(null);
            setLoading(true);
            setTimeout(() => {
              const removedIds = loadRemovedIds();
              const filtered = initialWishlist.filter((item) => !removedIds.includes(item.id));
              setWishlistItems(filtered);
              setLoading(false);
            }, 400);
          }}>
            Try Again
          </button>
        </div>
      )}

      <div className="wishlist-count">
        <span className="count-label">Saved Items</span>
        <span className="count-value">{itemCount}</span>
      </div>

      <div className="wishlist-grid">
        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading your wishlist&hellip;</p>
          </div>
        )}

        {!loading && !error && wishlistItems.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">&#128149;</div>
            <h3 className="empty-title">Your wishlist is empty</h3>
            <p className="empty-description">
              Explore designs and save your favorites to create custom orders later.
            </p>
            <button className="explore-button" onClick={() => window.location.href = "/home"}>
              Browse Designs
            </button>
          </div>
        )}

        {!loading && !error && wishlistItems.map((item) => {
          const imageUrl = item.image || "";
          return (
            <article key={item.id} className="wishlist-card">
              <div className="wishlist-image-wrap">
                <img
                  src={imageUrl}
                  alt={item.title}
                  className="wishlist-image"
                  onError={(event) => {
                    event.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'%3E%3Crect width='400' height='500' fill='%23EFE7FB'/%3E%3Ctext x='200' y='250' font-family='serif' font-size='16' fill='%239b9b9b' text-anchor='middle'%3EImage unavailable%3C/text%3E%3C/svg%3E";
                  }}
                />
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.title} from wishlist`}
                >
                  &#10007;
                </button>
              </div>
              <div className="card-body">
                <div className="card-meta">
                  <span className="card-chip">{item.category}</span>
                </div>
                <h3 className="card-title">{item.title}</h3>
                <div className="card-actions">
                  <button
                    type="button"
                    className={`request-button ${item.requested ? "disabled" : ""}`}
                    onClick={() => openRequestModal(item)}
                    disabled={item.requested}
                  >
                    {item.requested ? "Request Created" : "Create Request"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {orders.length > 0 && (
        <section className="orders-section">
          <div className="orders-header">
            <h2 className="orders-title">My Orders</h2>
            <p className="orders-subtitle">
              Track your requested designs as they move through the workflow.
            </p>
          </div>
          <div className="orders-grid">
            {orders.map((order) => (
              <article key={order.id} className="order-card">
                <div className="order-card-top">
                  <div className="order-image-wrap">
                    <img src={order.image} alt={order.title} className="order-image" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  </div>
                  <div className="order-card-info">
                    <span className="card-chip">{order.category}</span>
                    <h3 className="card-title">{order.title}</h3>
                  </div>
                </div>
                <div className="order-progress">
                  {orderSteps.map((step, index) => {
                    const isComplete = index <= order.progress;
                    return (
                      <div key={step} className="order-step">
                        <div className={`order-step-icon ${isComplete ? "complete" : ""}`}>
                          {isComplete ? "\u2713" : index + 1}
                        </div>
                        <div className="order-step-label">{step}</div>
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
        <div className="wishlist-modal-overlay" onClick={closeRequestModal}>
          <div className="wishlist-modal" onClick={(event) => event.stopPropagation()}>
            <div className="wishlist-modal-header">
              <div>
                <p className="modal-label">Create Request</p>
                <h3 className="modal-title">{activeRequestItem.title}</h3>
              </div>
              <button
                type="button"
                className="wishlist-modal-close"
                onClick={closeRequestModal}
                aria-label="Close request modal"
              >
                &#215;
              </button>
            </div>

            <div className="wishlist-modal-body">
              <div className="wishlist-modal-image-wrap">
                <img src={activeRequestItem.image} alt={activeRequestItem.title} className="wishlist-modal-image" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              </div>

              <div className="wishlist-modal-form">
                {requestSuccess && (
                  <div className="wishlist-modal-success">
                    Request created successfully! Track it in My Orders.
                  </div>
                )}

                <div className="wishlist-modal-field">
                  <span className="wishlist-modal-field-label">Customer Name</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Enter customer name"
                    className="wishlist-modal-field-input"
                  />
                </div>

                <div className="wishlist-modal-field">
                  <span className="wishlist-modal-field-label">Deadline Date</span>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(event) => setDeadlineDate(event.target.value)}
                    className="wishlist-modal-field-input"
                  />
                </div>

                <div className="wishlist-modal-field">
                  <span className="wishlist-modal-field-label">Special Notes</span>
                  <textarea
                    rows="4"
                    value={specialNotes}
                    onChange={(event) => setSpecialNotes(event.target.value)}
                    placeholder="Add any design instructions or delivery notes"
                    className="wishlist-modal-field-textarea"
                  />
                </div>

                <div className="wishlist-modal-buttons">
                  <button
                    type="button"
                    className={`wishlist-modal-btn wishlist-modal-btn--submit ${requestSuccess ? "disabled" : ""}`}
                    onClick={submitRequest}
                    disabled={requestSuccess}
                  >
                    {requestSuccess ? "Submitted" : "Submit"}
                  </button>
                  <button
                    type="button"
                    className="wishlist-modal-btn wishlist-modal-btn--cancel"
                    onClick={closeRequestModal}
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
  );
}
