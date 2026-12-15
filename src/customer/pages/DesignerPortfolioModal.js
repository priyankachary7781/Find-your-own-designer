import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl, normalizeImageArray } from "../../utils/imageAsset";
import "./DesignerPortfolioModal.css";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function DesignerPortfolioModal({ designer, onClose }) {
  const [details, setDetails] = useState(designer);
  const [requestForm, setRequestForm] = useState({
    dressType: "", description: "", fabricDetails: "", targetDeliveryDate: "",
    trialDate: "", budget: "", measurements: "",
  });
  const [referenceFile, setReferenceFile] = useState(null);
  const [referencePreview, setReferencePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("portfolio");
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    api.get(`/tailors/${designer.id}`)
      .then(({ tailor, reviews }) => {
        if (!active) return;
        setDetails({
          ...designer,
          name: tailor.businessName || tailor.user?.name || designer.name,
          title: tailor.serviceTypes?.join(" · ") || tailor.specialization?.join(" · ") || designer.title,
          bio: tailor.bio || "",
          image: toImageUrl(tailor.user?.profileImage),
          rating: tailor.rating || 0,
          reviewCount: tailor.reviewCount || 0,
          tags: [...(tailor.specialization || []), ...(tailor.serviceTypes || [])],
          startingPrice: tailor.startingPrice || 0,
          location: tailor.location || tailor.user?.location || "",
          portfolioImages: normalizeImageArray(tailor.portfolioImages).map((img) => toImageUrl(img)),
          reviews: reviews || [],
        });
      })
      .catch((error) => toast.error(error.message || "Unable to load tailor profile"));
    return () => { active = false; };
  }, [designer]);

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

  const handleReferenceFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    setReferenceFile(file);
    setReferencePreview(URL.createObjectURL(file));
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      let referenceImages = [];
      if (referenceFile) {
        const formData = new FormData();
        formData.append("file", referenceFile);
        const uploaded = await api.post("/upload", formData);
        referenceImages = [{
          url: uploaded.url,
          publicId: uploaded.publicId,
          format: uploaded.format,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
        }];
      }
      await api.post("/orders", { ...requestForm, tailorId: designer.id, referenceImages });
      toast.success("Order request sent");
      setRequestForm({ dressType: "", description: "", fabricDetails: "", targetDeliveryDate: "", trialDate: "", budget: "", measurements: "" });
      setReferenceFile(null);
      setReferencePreview(null);
      setActiveTab("portfolio");
    } catch (error) {
      toast.error(error.message || "Unable to send order request");
    } finally {
      setSubmitting(false);
    }
  };

  const ratingStars = (rating) => {
    const full = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    return { full, hasHalf };
  };

  const portfolioImages = details.portfolioImages || [];
  const mainImage = portfolioImages[activeImageIndex] || details.image || "";

  return (
    <div
      className="designer-profile-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="designer-profile-backdrop" onClick={onClose} />

      <section className="designer-profile-panel" role="dialog" aria-modal="true" aria-labelledby="designer-profile-title">
        <button
          type="button"
          className="designer-profile-close"
          onClick={onClose}
          aria-label="Close designer profile"
        >
          ✕
        </button>

        <div className="designer-profile-header">
          {mainImage && (
            <div className="designer-profile-hero-image">
              <img src={mainImage} alt="" className="designer-profile-hero-img" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              <div className="designer-profile-hero-gradient" />
            </div>
          )}
          <div className="designer-profile-hero-content">
            <div className="designer-profile-badge-row">
              <span className="designer-profile-badge">Verified Designer</span>
              <span className="designer-profile-badge">{details.rating} ★ ({details.reviewCount} reviews)</span>
            </div>
            <h1 id="designer-profile-title" className="designer-profile-name">{details.name}</h1>
            <p className="designer-profile-title">{details.title}</p>
            <p className="designer-profile-location">📍 {details.location}</p>
            <div className="designer-profile-price">
              Starting from <span>₹{details.startingPrice || 4500}</span>
            </div>
          </div>
          <div className="designer-profile-actions">
            <button
              type="button"
              className="designer-profile-btn designer-profile-btn--primary"
              onClick={() => setActiveTab("portfolio")}
            >
              View Portfolio
            </button>
            <button
              type="button"
              className="designer-profile-btn designer-profile-btn--outline"
              onClick={() => setActiveTab("request")}
            >
              Request Custom Work
            </button>
          </div>
        </div>

        <div className="designer-profile-tabs">
          <button
            type="button"
            className={`designer-profile-tab ${activeTab === "portfolio" ? "designer-profile-tab--active" : ""}`}
            onClick={() => setActiveTab("portfolio")}
          >
            Portfolio
          </button>
          <button
            type="button"
            className={`designer-profile-tab ${activeTab === "about" ? "designer-profile-tab--active" : ""}`}
            onClick={() => setActiveTab("about")}
          >
            About
          </button>
          <button
            type="button"
            className={`designer-profile-tab ${activeTab === "reviews" ? "designer-profile-tab--active" : ""}`}
            onClick={() => setActiveTab("reviews")}
          >
            Reviews ({details.reviewCount || 0})
          </button>
          <button
            type="button"
            className={`designer-profile-tab ${activeTab === "request" ? "designer-profile-tab--active" : ""}`}
            onClick={() => setActiveTab("request")}
          >
            Request
          </button>
        </div>

        <div className="designer-profile-content">
          {activeTab === "portfolio" && (
            <div className="designer-profile-portfolio">
              <div className="designer-profile-main-view">
                {mainImage && (
                  <img src={mainImage} alt={`${details.name} portfolio`} className="designer-profile-main-img" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                )}
                <div className="designer-profile-nav">
                  <button
                    type="button"
                    className="designer-profile-nav-btn designer-profile-nav-btn--prev"
                    onClick={() => setActiveImageIndex((prev) => (prev - 1 + portfolioImages.length) % portfolioImages.length)}
                    disabled={portfolioImages.length <= 1}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="designer-profile-nav-btn designer-profile-nav-btn--next"
                    onClick={() => setActiveImageIndex((prev) => (prev + 1) % portfolioImages.length)}
                    disabled={portfolioImages.length <= 1}
                  >
                    ›
                  </button>
                </div>
                <div className="designer-profile-thumbnails">
                  {portfolioImages.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      className={`designer-profile-thumb ${idx === activeImageIndex ? "designer-profile-thumb--active" : ""}`}
                      onClick={() => setActiveImageIndex(idx)}
                    >
                      <img src={img} alt="" className="designer-profile-thumb-img" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "about" && (
            <div className="designer-profile-about">
              <div className="designer-profile-avatar">
                {details.image ? (
                  <img
                    src={details.image}
                    alt={details.name}
                    className="designer-profile-avatar-img"
                    onError={(event) => { event.currentTarget.style.display = "none"; }}
                  />
                ) : (
                  <span className="designer-profile-avatar-img designer-profile-avatar-placeholder" aria-hidden="true">
                    {(details.name || "?").charAt(0)}
                  </span>
                )}
              </div>
              <h2 className="designer-profile-section-title">About {details.name}</h2>
              <p className="designer-profile-bio">
                {details.bio || "Bespoke tailoring crafted with care and attention to every detail."}
              </p>
              {(details.tags || []).length > 0 && (
                <div className="designer-profile-specialties">
                  <h3 className="designer-profile-subtitle">Specializations</h3>
                  <div className="designer-profile-tag-list">
                    {(details.tags || []).map((tag) => (
                      <span key={tag} className="designer-profile-tag">#{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="designer-profile-reviews">
              <h2 className="designer-profile-section-title">Customer Reviews</h2>
              {(details.reviews || []).length > 0 ? (
                <div className="designer-profile-reviews-list">
                  {(details.reviews || []).map((review) => (
                    <article key={review._id} className="designer-profile-review-card">
                      <div className="designer-profile-review-header">
                        <span className="designer-profile-review-customer">{review.customer?.name || "Customer"}</span>
                        <span className="designer-profile-review-rating">★ {review.rating}</span>
                      </div>
                      <p className="designer-profile-review-text">{review.comment}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="designer-profile-empty">
                  <p className="designer-profile-empty-text">No reviews yet. Be the first to share your experience.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "request" && (
            <form onSubmit={submitRequest} className="designer-profile-request-form">
              <h2 className="designer-profile-section-title">Request Custom Work</h2>
              <p className="designer-profile-form-intro">
                Share your design requirements and we&rsquo;ll get back to you with a quote.
              </p>

              <div className="designer-profile-form-grid">
                <div className="designer-profile-form-field">
                  <label className="designer-profile-form-label">Garment Type</label>
                  <input
                    type="text"
                    placeholder="e.g. Bridal Lehenga, Silk Saree"
                    value={requestForm.dressType}
                    onChange={(e) => setRequestForm({ ...requestForm, dressType: e.target.value })}
                    className="designer-profile-form-input"
                  />
                </div>
                <div className="designer-profile-form-field">
                  <label className="designer-profile-form-label">Budget (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 15000"
                    value={requestForm.budget}
                    onChange={(e) => setRequestForm({ ...requestForm, budget: e.target.value })}
                    className="designer-profile-form-input"
                  />
                </div>
                <div className="designer-profile-form-field">
                  <label className="designer-profile-form-label">Design Details</label>
                  <textarea
                    placeholder="Share your design ideas, fabric preferences, silhouette..."
                    value={requestForm.description}
                    onChange={(e) => setRequestForm({ ...requestForm, description: e.target.value })}
                    className="designer-profile-form-textarea"
                  />
                </div>
                <div className="designer-profile-form-field">
                  <label className="designer-profile-form-label">Fabric Details</label>
                  <input
                    type="text"
                    placeholder="e.g. Silk, Chiffon, Cotton"
                    value={requestForm.fabricDetails}
                    onChange={(e) => setRequestForm({ ...requestForm, fabricDetails: e.target.value })}
                    className="designer-profile-form-input"
                  />
                </div>
                <div className="designer-profile-form-field">
                  <label className="designer-profile-form-label">Measurements</label>
                  <textarea
                    placeholder="Chest, waist, hips, shoulder, sleeve length, inseam..."
                    value={requestForm.measurements}
                    onChange={(e) => setRequestForm({ ...requestForm, measurements: e.target.value })}
                    className="designer-profile-form-textarea"
                  />
                </div>
                <div className="designer-profile-form-field designer-profile-form-field--full">
                  <label className="designer-profile-form-label">Target Delivery Date</label>
                  <input
                    type="date"
                    value={requestForm.targetDeliveryDate}
                    onChange={(e) => setRequestForm({ ...requestForm, targetDeliveryDate: e.target.value })}
                    className="designer-profile-form-input"
                  />
                </div>
                <div className="designer-profile-form-field designer-profile-form-field--full">
                  <label className="designer-profile-form-label">Trial Date</label>
                  <input
                    type="date"
                    value={requestForm.trialDate}
                    onChange={(e) => setRequestForm({ ...requestForm, trialDate: e.target.value })}
                    className="designer-profile-form-input"
                  />
                </div>
                <div className="designer-profile-form-field designer-profile-form-field--full">
                  <label className="designer-profile-form-label">Reference Image</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleReferenceFileChange}
                    className="designer-profile-form-file"
                  />
                  {referencePreview && (
                    <img src={referencePreview} alt="Reference preview" className="designer-profile-reference-preview" />
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="designer-profile-btn designer-profile-btn--primary designer-profile-btn--full"
                disabled={submitting}
              >
                {submitting ? "Sending&hellip;" : "Send Request"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}