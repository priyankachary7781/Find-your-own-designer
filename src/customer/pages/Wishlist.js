import { useState } from "react";
import api from "../../services/api";
import { toast } from "react-toastify";
import "./Wishlist.css";

const initialWishlist = [
  {
    id: 1,
    title: "Heavy Bridal Gown",
    category: "Bridal Inspiration",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    requested: false,
    designer: "Naina Shah",
    price: "₹45,000",
  },
  {
    id: 2,
    title: "Silk Pattern Set",
    category: "Luxury Silk",
    image:
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80",
    requested: false,
    designer: "Riya Malhotra",
    price: "₹32,000",
  },
  {
    id: 3,
    title: "Elegant Evening Wear",
    category: "Cocktail Ready",
    image:
      "https://images.unsplash.com/photo-1520975921260-f12dd7e8a15e?auto=format&fit=crop&w=900&q=80",
    requested: false,
    designer: "Meera Joshi",
    price: "₹28,000",
  },
  {
    id: 4,
    title: "Modern Saree Drape",
    category: "Festive Design",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
    requested: false,
    designer: "Aanya Studio",
    price: "₹38,000",
  },
];

const orderSteps = [
  "Requested",
  "Accepted",
  "In Progress",
  "Out for Delivery",
  "Delivered",
];

export default function Wishlist() {
  const [wishlistItems, setWishlistItems] = useState(initialWishlist);
  const [orders, setOrders] = useState([]);
  const [activeRequestItem, setActiveRequestItem] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [specialNotes, setSpecialNotes] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const removeItem = (id) => {
    setWishlistItems((items) => items.filter((item) => item.id !== id));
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

  const submitRequest = async () => {
    if (!customerName.trim() || !deadlineDate.trim()) {
      toast.error("Please fill in customer name and deadline date");
      return;
    }

    try {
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
      toast.success("Request created successfully! Track it in My Orders.");
    } catch (error) {
      toast.error("Unable to create request");
    }
  };

  return (
    <div className="customer-wishlist">
      <div className="customer-wishlist-header">
        <h1 className="customer-wishlist-title">Wishlist</h1>
        <p className="customer-wishlist-subtitle">
          Save your favorite designs and move them into requests when you&rsquo;re ready to turn ideas into custom work.
        </p>
      </div>

      {wishlistItems.length ? (
        <div className="customer-wishlist-grid">
          {wishlistItems.map((item) => (
            <article key={item.id} className="customer-wishlist-card">
              <div className="customer-wishlist-card-image-wrap">
                <img
                  src={item.image}
                  alt={item.title}
                  className="customer-wishlist-card-image"
                  loading="lazy"
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
                <button
                  type="button"
                  className="customer-wishlist-remove-btn"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.title} from wishlist`}
                >
                  ✕
                </button>
                <div className="customer-wishlist-card-category">
                  {item.category}
                </div>
              </div>
              <div className="customer-wishlist-card-body">
                <div className="customer-wishlist-card-header">
                  <h3 className="customer-wishlist-card-title">{item.title}</h3>
                  <span className="customer-wishlist-card-price">{item.price}</span>
                </div>
                <div className="customer-wishlist-card-designer">
                  <span>by {item.designer}</span>
                </div>
                <div className="customer-wishlist-card-actions">
                  <button
                    type="button"
                    className={`customer-wishlist-request-btn ${item.requested ? "customer-wishlist-request-btn--disabled" : ""}`}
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
        <div className="customer-wishlist-empty">
          <div className="customer-wishlist-empty-icon">🤍</div>
          <h2 className="customer-wishlist-empty-title">Your wishlist is empty</h2>
          <p className="customer-wishlist-empty-subtitle">
            Explore designs and save your favorites to create custom orders later.
          </p>
        </div>
      )}

      {orders.length > 0 && (
        <section className="customer-wishlist-orders">
          <div className="customer-wishlist-orders-header">
            <h2 className="customer-wishlist-orders-title">My Orders</h2>
            <p className="customer-wishlist-orders-subtitle">
              Track your requested designs as they move through the workflow.
            </p>
          </div>
          <div className="customer-wishlist-orders-grid">
            {orders.map((order) => (
              <article key={order.id} className="customer-wishlist-order-card">
                <div className="customer-wishlist-order-top">
                  <div className="customer-wishlist-order-image">
                    <img src={order.image} alt={order.title} className="customer-wishlist-order-img" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  </div>
                  <div className="customer-wishlist-order-info">
                    <span className="customer-wishlist-order-category">{order.category}</span>
                    <h3 className="customer-wishlist-order-title">{order.title}</h3>
                  </div>
                </div>
                <div className="customer-wishlist-order-progress">
                  {orderSteps.map((step, index) => {
                    const isComplete = index <= order.progress;
                    return (
                      <div key={step} className="customer-wishlist-order-step">
                        <div className={`customer-wishlist-order-step-icon ${isComplete ? "customer-wishlist-order-step-icon--complete" : ""}`}>
                          {isComplete ? "✓" : index + 1}
                        </div>
                        <span className="customer-wishlist-order-step-label">{step}</span>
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
        <div className="customer-wishlist-modal-overlay" onClick={closeRequestModal}>
          <div className="customer-wishlist-modal" onClick={(e) => e.stopPropagation()}>
            <div className="customer-wishlist-modal-header">
              <div>
                <p className="customer-wishlist-modal-label">Create Request</p>
                <h3 className="customer-wishlist-modal-title">{activeRequestItem.title}</h3>
              </div>
              <button
                type="button"
                className="customer-wishlist-modal-close"
                onClick={closeRequestModal}
                aria-label="Close request modal"
              >
                ✕
              </button>
            </div>

            <div className="customer-wishlist-modal-body">
              <div className="customer-wishlist-modal-image-wrap">
                <img src={activeRequestItem.image} alt={activeRequestItem.title} className="customer-wishlist-modal-image" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              </div>

              <form className="customer-wishlist-modal-form">
                {requestSuccess && (
                  <div className="customer-wishlist-modal-success">
                    Request created successfully! Track it in My Orders.
                  </div>
                )}
                {!requestSuccess && (
                  <>
                    <div className="customer-wishlist-modal-field">
                      <label className="customer-wishlist-modal-field-label">Customer Name</label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Enter customer name"
                        className="customer-wishlist-modal-field-input"
                      />
                    </div>

                    <div className="customer-wishlist-modal-field">
                      <label className="customer-wishlist-modal-field-label">Deadline Date</label>
                      <input
                        type="date"
                        value={deadlineDate}
                        onChange={(e) => setDeadlineDate(e.target.value)}
                        className="customer-wishlist-modal-field-input"
                      />
                    </div>

                    <div className="customer-wishlist-modal-field">
                      <label className="customer-wishlist-modal-field-label">Special Notes</label>
                      <textarea
                        rows="4"
                        value={specialNotes}
                        onChange={(e) => setSpecialNotes(e.target.value)}
                        placeholder="Add any design instructions or delivery notes"
                        className="customer-wishlist-modal-field-textarea"
                      />
                    </div>

                    <div className="customer-wishlist-modal-actions">
                      <button
                        type="button"
                        className="customer-wishlist-modal-btn customer-wishlist-modal-btn--cancel"
                        onClick={closeRequestModal}
                      >
                        {requestSuccess ? "Close" : "Cancel"}
                      </button>
                      <button
                        type="button"
                        className="customer-wishlist-modal-btn customer-wishlist-modal-btn--submit"
                        onClick={submitRequest}
                        disabled={requestSuccess}
                      >
                        {requestSuccess ? "Submitted" : "Submit"}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}