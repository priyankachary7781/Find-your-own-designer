import { useState } from "react";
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
    <div className="page-content wishlist-page">
      <div className="wishlist-header">
        <h2 className="page-title">Wishlist</h2>
        <p className="wishlist-subtitle">
          Save your favorite designs and move them into requests when you're ready to turn ideas into custom work.
        </p>
      </div>

      {wishlistItems.length ? (
        <div className="feed-container wishlist-grid">
          {wishlistItems.map((item) => (
            <article key={item.id} className="wishlist-card">
              <div className="wishlist-image-wrap">
                <img
                  className="wishlist-image"
                  src={item.image}
                  alt={item.title}
                />
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.title}`}
                >
                  🗑
                </button>
              </div>
              <div className="card-body">
                <span className="card-chip">{item.category}</span>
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
          ))}
        </div>
      ) : (
        <div className="empty-state">
          Your wishlist is empty. Explore designs to add them here!
        </div>
      )}

      {orders.length > 0 && (
        <section className="orders-section">
          <div className="orders-header">
            <h2>My Orders</h2>
            <p>Track your requested designs as they move through the workflow.</p>
          </div>
          <div className="orders-grid">
            {orders.map((order) => (
              <article key={order.id} className="order-card">
                <div className="order-card-top">
                  <div className="order-image-wrap">
                    <img src={order.image} alt={order.title} />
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
                          {isComplete ? "✓" : index + 1}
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
        <div className="wishlist-modal-overlay">
          <div className="wishlist-modal">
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
                ×
              </button>
            </div>

            <div className="wishlist-modal-body">
              <div className="wishlist-modal-image">
                <img src={activeRequestItem.image} alt={activeRequestItem.title} />
              </div>

              <div className="wishlist-modal-form">
                {requestSuccess && (
                  <div className="wishlist-modal-success">
                    Request created successfully! Track it in My Orders.
                  </div>
                )}

                <label className="wishlist-modal-field">
                  <span>Customer Name</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                  />
                </label>

                <label className="wishlist-modal-field">
                  <span>Deadline Date</span>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                  />
                </label>

                <label className="wishlist-modal-field">
                  <span>Special Notes</span>
                  <textarea
                    rows="4"
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    placeholder="Add any design instructions or delivery notes"
                  />
                </label>

                <div className="wishlist-modal-buttons">
                  <button
                    type="button"
                    className="request-button"
                    onClick={submitRequest}
                    disabled={requestSuccess}
                  >
                    {requestSuccess ? "Submitted" : "Submit"}
                  </button>
                  <button
                    type="button"
                    className="cancel-button"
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