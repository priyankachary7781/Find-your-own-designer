import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import {
  SESSION_EXPIRED_REASON,
  clearAuthState,
  getAuthState,
  setPendingRedirect,
  setRedirectReason,
} from "../../auth/authSession";
import { toImageUrl, normalizeImageArray } from "../../utils/imageAsset";
import "./DesignerProfile.css";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='750' viewBox='0 0 600 750'%3E%3Crect width='600' height='750' fill='%23EFE7FB'/%3E%3Ctext x='300' y='375' font-family='Georgia, serif' font-size='20' fill='%239b9b9b' text-anchor='middle'%3EImage unavailable%3C/text%3E%3C/svg%3E";

const handleImageError = (event) => {
  event.currentTarget.src = IMAGE_PLACEHOLDER;
};

const getInitials = (name) =>
  (name || "D")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const formatPrice = (value) => `\u20B9${Number(value || 0).toLocaleString("en-IN")}`;

const formatReviewDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

function StarRow({ rating, className = "" }) {
  const filled = Math.round(Number(rating) || 0);
  return (
    <span className={`star-row ${className}`} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={`star ${star <= filled ? "star--filled" : "star--empty"}`}>
          &#9733;
        </span>
      ))}
    </span>
  );
}

const emptyRequestForm = {
  dressType: "",
  description: "",
  fabricDetails: "",
  targetDeliveryDate: "",
  trialDate: "",
  budget: "",
  measurements: "",
};

export default function DesignerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const portfolioRef = useRef(null);
  const requestRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [tailor, setTailor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [requestForm, setRequestForm] = useState(emptyRequestForm);
  const [referenceFile, setReferenceFile] = useState(null);
  const [referencePreview, setReferencePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [messaging, setMessaging] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    api.get(`/tailors/${id}`)
      .then(({ tailor: rawTailor, reviews: rawReviews }) => {
        if (!active) return;
        if (!rawTailor) {
          setLoadError("Designer not found.");
          return;
        }
        const tags = [...new Set([...(rawTailor.specialization || []), ...(rawTailor.serviceTypes || [])])];
        setTailor({
          id: rawTailor.id || rawTailor._id,
          userId: rawTailor.user?._id || rawTailor.user?.id || rawTailor.id || rawTailor._id,
          name: rawTailor.businessName || rawTailor.user?.name || "Designer",
          title:
            rawTailor.serviceTypes?.join(" \u00B7 ") ||
            rawTailor.specialization?.join(" \u00B7 ") ||
            "Custom tailoring",
          bio: rawTailor.bio || "",
          avatar: toImageUrl(rawTailor.user?.profileImage),
          location: rawTailor.location || rawTailor.user?.location || "",
          rating: Number(rawTailor.rating) || 0,
          reviewCount: Number(rawTailor.reviewCount) || 0,
          startingPrice: Number(rawTailor.startingPrice) || 0,
          verificationStatus: rawTailor.verificationStatus || "",
          tags,
          portfolioImages: normalizeImageArray(rawTailor.portfolioImages)
            .map((img) => toImageUrl(img))
            .filter(Boolean),
        });
        setReviews(
          (rawReviews || []).map((review) => ({
            id: review._id || review.id,
            customerName: review.customer?.name || "Customer",
            customerAvatar: toImageUrl(review.customer?.profileImage),
            rating: Number(review.rating) || 0,
            comment: review.comment || "",
            createdAt: review.createdAt || "",
            finishedImages: normalizeImageArray(review.finishedImages)
              .map((img) => toImageUrl(img))
              .filter(Boolean),
          }))
        );
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error.status === 404
            ? "Designer not found. This profile may have been removed."
            : error.message || "Unable to load designer profile"
        );
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!lightbox) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setLightbox(null);
      if (event.key === "ArrowRight") {
        setLightbox((current) =>
          current && current.images.length > 1
            ? { ...current, index: (current.index + 1) % current.images.length }
            : current
        );
      }
      if (event.key === "ArrowLeft") {
        setLightbox((current) =>
          current && current.images.length > 1
            ? { ...current, index: (current.index - 1 + current.images.length) % current.images.length }
            : current
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  useEffect(() => {
    return () => {
      if (referencePreview && referencePreview.startsWith("blob:")) {
        URL.revokeObjectURL(referencePreview);
      }
    };
  }, [referencePreview]);

  const openLightbox = useCallback((images, index) => {
    if (!images || images.length === 0) return;
    setLightbox({ images, index: Math.min(Math.max(index, 0), images.length - 1) });
  }, []);

  const stepLightbox = (delta) => {
    setLightbox((current) =>
      current && current.images.length > 1
        ? { ...current, index: (current.index + delta + current.images.length) % current.images.length }
        : current
    );
  };

  const scrollToSection = (ref) => {
    if (ref.current) ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const requireCustomerToCreateRequest = () => {
    const from = `${location.pathname}${location.search || ""}`;
    const auth = getAuthState();
    if (auth.status === "expired") {
      setPendingRedirect(from);
      setRedirectReason(SESSION_EXPIRED_REASON);
      clearAuthState();
      navigate("/login", { state: { from, reason: SESSION_EXPIRED_REASON } });
      return false;
    }
    if (auth.status !== "authenticated") {
      setPendingRedirect(from);
      navigate("/login", { state: { from } });
      return false;
    }
    if (auth.role !== "CUSTOMER") {
      toast.error("Only customers can send requests to designers.");
      return false;
    }
    return true;
  };

  const handleMessageDesigner = async () => {
    if (!tailor || messaging) return;
    const from = `${location.pathname}${location.search || ""}`;
    const auth = getAuthState();
    if (auth.status === "expired") {
      setPendingRedirect(from);
      setRedirectReason(SESSION_EXPIRED_REASON);
      clearAuthState();
      navigate("/login", { state: { from, reason: SESSION_EXPIRED_REASON } });
      return;
    }
    if (auth.status !== "authenticated") {
      setPendingRedirect(from);
      navigate("/login", { state: { from } });
      return;
    }
    if (auth.role !== "CUSTOMER") {
      navigate("/messages");
      return;
    }
    setMessaging(true);
    try {
      const data = await api.post("/conversations", { tailorId: tailor.userId });
      const conversationId = data.conversation?._id || data.conversation?.id;
      navigate(conversationId ? `/customer/messages?conversationId=${conversationId}` : "/customer/messages");
    } catch (error) {
      toast.error(error.message || "Unable to open a conversation with this designer");
    } finally {
      setMessaging(false);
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

  const handleReferenceFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const fileError = validateFile(file);
    if (fileError) {
      toast.error(fileError);
      event.target.value = "";
      return;
    }
    setReferenceFile(file);
    setReferencePreview(URL.createObjectURL(file));
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    if (!tailor || !requireCustomerToCreateRequest()) return;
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
      await api.post("/orders", { ...requestForm, tailorId: tailor.userId, referenceImages });
      toast.success("Order request sent");
      setRequestForm(emptyRequestForm);
      setReferenceFile(null);
      setReferencePreview(null);
    } catch (error) {
      toast.error(error.message || "Unable to send order request");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="designer-public-page">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading designer profile&hellip;</p>
        </div>
      </div>
    );
  }

  if (loadError || !tailor) {
    return (
      <div className="designer-public-page">
        <div className="profile-error-state">
          <div className="empty-icon">&#128100;</div>
          <h2 className="profile-state-title">Profile Unavailable</h2>
          <p className="profile-state-text">{loadError || "Designer not found."}</p>
          <div className="profile-state-actions">
            <button type="button" className="btn btn--primary" onClick={() => navigate(-1)}>
              Go Back
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate("/home")}>
              Browse Designers
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tags = tailor.tags || [];
  const portfolioImages = tailor.portfolioImages || [];
  const hasReviews = tailor.reviewCount > 0 && reviews.length > 0;

  return (
    <div className="designer-public-page">
      <div className="designer-public-topbar">
        <button type="button" className="back-button" onClick={() => navigate(-1)}>
          &#8592; Back
        </button>
      </div>

      <section className="profile-hero">
        <div className="profile-hero-main">
          <div className="profile-avatar-wrap">
            <span className="profile-avatar-initials">{getInitials(tailor.name)}</span>
            {tailor.avatar && (
              <img
                src={tailor.avatar}
                alt={tailor.name}
                className="profile-avatar-img"
                onError={(event) => { event.currentTarget.style.display = "none"; }}
              />
            )}
          </div>

          <div className="profile-hero-info">
            <div className="badge-row">
              {tailor.verificationStatus === "VERIFIED" && (
                <span className="profile-badge">Verified Designer</span>
              )}
              {hasReviews && (
                <span className="profile-badge profile-badge--rating">
                  {tailor.rating.toFixed(1)} &#9733; ({tailor.reviewCount} review{tailor.reviewCount === 1 ? "" : "s"})
                </span>
              )}
              {!hasReviews && tailor.reviewCount === 0 && (
                <span className="profile-badge profile-badge--muted">New Designer</span>
              )}
            </div>

            <h1 className="profile-name">{tailor.name}</h1>
            <p className="profile-title-line">{tailor.title}</p>
            {tailor.location && <p className="profile-location">&#9873; {tailor.location}</p>}

            {hasReviews && (
              <div className="profile-rating-row">
                <StarRow rating={tailor.rating} />
                <span className="profile-rating-text">
                  {tailor.rating.toFixed(1)} &middot; {tailor.reviewCount} review{tailor.reviewCount === 1 ? "" : "s"}
                </span>
              </div>
            )}

            {tailor.startingPrice > 0 && (
              <p className="profile-price">
                Starting from <span className="profile-price-value">{formatPrice(tailor.startingPrice)}</span>
              </p>
            )}

            {tailor.bio && <p className="profile-bio">{tailor.bio}</p>}

            {tags.length > 0 && (
              <div className="tag-row">
                {tags.map((tag) => (
                  <span key={tag} className="tag-chip">{tag}</span>
                ))}
              </div>
            )}

            <div className="profile-actions">
              <button type="button" className="btn btn--primary" onClick={() => scrollToSection(portfolioRef)}>
                View Portfolio
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => { if (requireCustomerToCreateRequest()) scrollToSection(requestRef); }}>
                Create Request
              </button>
              <button type="button" className="btn btn--ghost" onClick={handleMessageDesigner} disabled={messaging}>
                {messaging ? "Opening\u2026" : "Message Designer"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="profile-section" ref={portfolioRef}>
        <div className="profile-section-header">
          <h2 className="profile-section-title">Portfolio</h2>
          <p className="profile-section-subtitle">
            {portfolioImages.length > 0
              ? `${portfolioImages.length} design${portfolioImages.length === 1 ? "" : "s"} &middot; tap any piece to view it up close`
              : "Recent work from this designer"}
          </p>
        </div>

        {portfolioImages.length > 0 ? (
          <div className="portfolio-grid">
            {portfolioImages.map((imageUrl, index) => (
              <button
                key={`${imageUrl}-${index}`}
                type="button"
                className="portfolio-item"
                onClick={() => openLightbox(portfolioImages, index)}
                aria-label={`View portfolio design ${index + 1}`}
              >
                <img src={imageUrl} alt={`${tailor.name} design ${index + 1}`} className="portfolio-img" onError={handleImageError} />
                <span className="portfolio-item-overlay">
                  <span className="portfolio-item-caption">View design</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="profile-empty">
            <div className="empty-icon">&#128444;</div>
            <h3 className="profile-empty-title">No portfolio pieces yet</h3>
            <p className="profile-empty-text">
              This designer hasn&rsquo;t added any portfolio images yet. You can still send a custom request below.
            </p>
          </div>
        )}
      </section>

      <section className="profile-section">
        <div className="profile-section-header">
          <h2 className="profile-section-title">Reviews</h2>
          <p className="profile-section-subtitle">
            {hasReviews
              ? `${tailor.reviewCount} verified review${tailor.reviewCount === 1 ? "" : "s"}`
              : "What customers say about working with this designer"}
          </p>
        </div>

        {hasReviews ? (
          <>
            <div className="reviews-summary">
              <span className="reviews-summary-value">{tailor.rating.toFixed(1)}</span>
              <div className="reviews-summary-meta">
                <StarRow rating={tailor.rating} />
                <span className="reviews-summary-count">
                  Based on {tailor.reviewCount} review{tailor.reviewCount === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="reviews-list">
              {reviews.map((review) => (
                <article key={review.id} className="review-card">
                  <div className="review-card-header">
                    <div className="review-customer">
                      <span className="review-avatar-wrap">
                        <span className="review-avatar-initials">{getInitials(review.customerName)}</span>
                        {review.customerAvatar && (
                          <img
                            src={review.customerAvatar}
                            alt=""
                            className="review-avatar-img"
                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                          />
                        )}
                      </span>
                      <span className="review-customer-name">{review.customerName}</span>
                    </div>
                    <div className="review-meta">
                      <StarRow rating={review.rating} />
                      {review.createdAt && <span className="review-date">{formatReviewDate(review.createdAt)}</span>}
                    </div>
                  </div>
                  {review.comment && <p className="review-comment">{review.comment}</p>}
                  {review.finishedImages.length > 0 && (
                    <div className="review-finished-row">
                      {review.finishedImages.map((imageUrl, imageIndex) => (
                        <button
                          key={`${imageUrl}-${imageIndex}`}
                          type="button"
                          className="review-finished-thumb"
                          onClick={() => openLightbox(review.finishedImages, imageIndex)}
                          aria-label="View finished design photo"
                        >
                          <img src={imageUrl} alt="Finished design" onError={handleImageError} />
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="profile-empty">
            <div className="empty-icon">&#9733;</div>
            <h3 className="profile-empty-title">No reviews yet</h3>
            <p className="profile-empty-text">
              This designer hasn&rsquo;t received any reviews yet. Be the first to share your experience.
            </p>
          </div>
        )}
      </section>

      <section className="profile-section" ref={requestRef}>
        <div className="profile-section-header">
          <h2 className="profile-section-title">Request Custom Work</h2>
          <p className="profile-section-subtitle">
            Share your design requirements and {tailor.name} will get back to you with a quote.
          </p>
        </div>

        <form onSubmit={submitRequest} className="request-form">
          <div className="request-form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="request-dress-type">Garment Type</label>
              <input
                id="request-dress-type"
                type="text"
                required
                placeholder="e.g. Bridal Lehenga, Silk Saree"
                value={requestForm.dressType}
                onChange={(event) => setRequestForm({ ...requestForm, dressType: event.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-budget">Budget (\u20B9)</label>
              <input
                id="request-budget"
                type="number"
                min="0"
                placeholder="e.g. 15000"
                value={requestForm.budget}
                onChange={(event) => setRequestForm({ ...requestForm, budget: event.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-description">Design Details</label>
              <textarea
                id="request-description"
                placeholder="Share your design ideas, fabric preferences, silhouette..."
                value={requestForm.description}
                onChange={(event) => setRequestForm({ ...requestForm, description: event.target.value })}
                className="form-textarea"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-fabric">Fabric Details</label>
              <input
                id="request-fabric"
                type="text"
                placeholder="e.g. Silk, Chiffon, Cotton"
                value={requestForm.fabricDetails}
                onChange={(event) => setRequestForm({ ...requestForm, fabricDetails: event.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-measurements">Measurements</label>
              <textarea
                id="request-measurements"
                placeholder="Chest, waist, hips, shoulder, sleeve length, inseam..."
                value={requestForm.measurements}
                onChange={(event) => setRequestForm({ ...requestForm, measurements: event.target.value })}
                className="form-textarea"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-delivery">Target Delivery Date</label>
              <input
                id="request-delivery"
                type="date"
                required
                value={requestForm.targetDeliveryDate}
                onChange={(event) => setRequestForm({ ...requestForm, targetDeliveryDate: event.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="request-trial">Trial Date</label>
              <input
                id="request-trial"
                type="date"
                value={requestForm.trialDate}
                onChange={(event) => setRequestForm({ ...requestForm, trialDate: event.target.value })}
                className="form-input"
              />
            </div>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="request-reference">Reference Image</label>
              <input
                id="request-reference"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleReferenceFileChange}
                className="form-file"
              />
              {referencePreview && (
                <img src={referencePreview} alt="Reference preview" className="reference-preview" />
              )}
            </div>
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            {submitting ? "Sending\u2026" : "Send Request"}
          </button>
        </form>
      </section>

      {lightbox && (
        <div className="image-lightbox" onClick={() => setLightbox(null)} role="dialog" aria-modal="true" aria-label="Image preview">
          <div className="image-lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <img
              src={lightbox.images[lightbox.index]}
              alt="Portfolio design preview"
              className="image-lightbox-img"
              onError={handleImageError}
            />
            {lightbox.images.length > 1 && (
              <>
                <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => stepLightbox(-1)} aria-label="Previous image">
                  &#8249;
                </button>
                <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => stepLightbox(1)} aria-label="Next image">
                  &#8250;
                </button>
                <span className="lightbox-counter">
                  {lightbox.index + 1} / {lightbox.images.length}
                </span>
              </>
            )}
          </div>
          <button type="button" className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close preview">
            &#215;
          </button>
        </div>
      )}
    </div>
  );
}
