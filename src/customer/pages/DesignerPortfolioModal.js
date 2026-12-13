import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl, normalizeImageArray } from "../../utils/imageAsset";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function DesignerPortfolioModal({ designer, onClose }) {
  const [details, setDetails] = useState(designer);
  const [requestForm, setRequestForm] = useState({ dressType: "", description: "", fabricDetails: "", targetDeliveryDate: "", trialDate: "", budget: "", measurements: "" });
  const [referenceFile, setReferenceFile] = useState(null);
  const [referencePreview, setReferencePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
          tags: [...(tailor.specialization || []), ...(tailor.serviceTypes || [])],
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
    } catch (error) {
      toast.error(error.message || "Unable to send order request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="portfolio-modal-backdrop"
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000, padding: "16px",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="portfolio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-modal-title"
        style={{
          background: AURA_CARD, borderRadius: 24, width: "min(92vw, 520px)",
          maxHeight: "90vh", overflow: "auto", display: "flex", flexDirection: "column",
          boxShadow: "0 24px 80px rgba(59,22,95,0.18)",
          border: `1px solid ${AURA_BORDER}`,
        }}
      >
        <button
          className="portfolio-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close portfolio"
          autoFocus
          style={{
            position: "absolute", top: 16, right: 16,
            width: 36, height: 36, borderRadius: "50%", border: `1px solid ${AURA_BORDER}`,
            background: "#fff", cursor: "pointer", fontSize: "22px",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: AURA_TEXT_DARK,
          }}
        >
          ×
        </button>
        <div className="portfolio-modal-profile" style={{ padding: "20px 20px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            {details.image && (
              <img src={details.image} alt="" className="portfolio-modal-avatar" style={{
                width: 44, height: 44, borderRadius: "50%", objectFit: "cover",
                border: `2px solid ${AURA_PRIMARY}`,
              }} />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="portfolio-modal-eyebrow" style={{ margin: 0, fontSize: "11px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>Designer portfolio</p>
              <h2 id="portfolio-modal-title" style={{ margin: "2px 0 2px", fontSize: "19px", fontWeight: "800", color: AURA_TEXT_DARK }}>{details.name}</h2>
              <p className="portfolio-modal-specialty" style={{ margin: 0, fontSize: "13px", color: AURA_TEXT_MUTED }}>{details.title}</p>
            </div>
            <span className="portfolio-modal-rating" aria-label={`Rated ${details.rating} out of 5`} style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              fontSize: "14px", fontWeight: "700", color: AURA_PRIMARY,
            }}>
              ★ {details.rating}
            </span>
          </div>

          {details.bio && (
            <p className="portfolio-modal-bio" style={{ margin: "12px 0 0", fontSize: "14px", color: AURA_TEXT_MUTED, lineHeight: 1.5 }}>
              {details.bio}
            </p>
          )}

          {(details.tags || []).length > 0 && (
            <div className="portfolio-modal-tags" aria-label="Specialties" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
              {(details.tags || []).map((tag) => (
                <span className="designer-tag" key={tag} style={{
                  display: "inline-block", padding: "4px 10px", borderRadius: 999,
                  background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                }}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          {(details.portfolioImages || []).length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 className="portfolio-modal-section-title" style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: "800", color: AURA_TEXT_DARK }}>Selected work</h3>
              <div className="portfolio-modal-grid" style={{
                display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10,
              }}>
                {(details.portfolioImages || []).map((imageUrl, index) => (
                  <div key={imageUrl} style={{
                    position: "relative", aspectRatio: "4 / 5", borderRadius: 14, overflow: "hidden", background: "#f5f2fa",
                  }}>
                    <img
                      src={imageUrl}
                      alt={`${details.name} portfolio look ${index + 1}`}
                      style={{
                        width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                        display: "block",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {(details.reviews || []).length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 className="portfolio-modal-section-title" style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: "800", color: AURA_TEXT_DARK }}>Reviews</h3>
              {(details.reviews || []).map((review) => (
                <p key={review._id} style={{ margin: "0 0 8px", fontSize: "13px", color: AURA_TEXT_MUTED, lineHeight: 1.4 }}>
                  <span style={{ fontWeight: "700", color: AURA_PRIMARY }}>★ {review.rating}</span>{" · "}
                  <span style={{ fontWeight: "600", color: AURA_TEXT_DARK }}>{review.customer?.name || "Customer"}</span>: {review.comment}
                </p>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={submitRequest} style={{ padding: "0 20px 20px" }}>
          <h3 className="portfolio-modal-section-title" style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: "800", color: AURA_TEXT_DARK }}>Request custom work</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Garment type</label>
              <input
                required placeholder="e.g. Bridal Lehenga"
                value={requestForm.dressType}
                onChange={(event) => setRequestForm({ ...requestForm, dressType: event.target.value })}
                style={{
                  width: "100%", padding: "10px 14px", height: 44,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Design details</label>
              <textarea
                placeholder="Share your design ideas, fabric preferences, silhouette..."
                value={requestForm.description}
                onChange={(event) => setRequestForm({ ...requestForm, description: event.target.value })}
                style={{
                  width: "100%", padding: "10px 14px", minHeight: 96,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none", resize: "vertical",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Fabric details</label>
              <input
                placeholder="e.g. Silk, Chiffon, Cotton"
                value={requestForm.fabricDetails}
                onChange={(event) => setRequestForm({ ...requestForm, fabricDetails: event.target.value })}
                style={{
                  width: "100%", padding: "10px 14px", height: 44,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Budget (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 15000"
                value={requestForm.budget}
                onChange={(event) => setRequestForm({ ...requestForm, budget: event.target.value })}
                style={{
                  width: "100%", padding: "10px 14px", height: 44,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none",
                }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Measurements</label>
              <textarea
                placeholder="Chest, waist, hips, shoulder, sleeve length, inseam..."
                value={requestForm.measurements}
                onChange={(event) => setRequestForm({ ...requestForm, measurements: event.target.value })}
                style={{
                  width: "100%", padding: "10px 14px", minHeight: 80,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none", resize: "vertical",
                }}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Target completion date</label>
                <input required type="date" value={requestForm.targetDeliveryDate} onChange={(event) => setRequestForm({ ...requestForm, targetDeliveryDate: event.target.value })} style={{
                  width: "100%", padding: "10px 14px", height: 44,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none",
                }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Trial date</label>
                <input type="date" value={requestForm.trialDate} onChange={(event) => setRequestForm({ ...requestForm, trialDate: event.target.value })} style={{
                  width: "100%", padding: "10px 14px", height: 44,
                  borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                  boxSizing: "border-box", outline: "none",
                }} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Reference image</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleReferenceFileChange} style={{
                width: "100%", padding: "10px 14px", height: 44,
                borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                boxSizing: "border-box", outline: "none",
              }} />
              {referencePreview && (
                <img src={referencePreview} alt="Reference preview" style={{
                  width: "100%", height: 120, objectFit: "cover", borderRadius: 12,
                  marginTop: 8, border: `1px solid ${AURA_BORDER}`,
                }} />
              )}
            </div>
            <button type="submit" disabled={submitting} style={{
              width: "100%", padding: "14px", borderRadius: 14, border: "none",
              background: submitting ? "#b7a8d8" : AURA_PRIMARY,
              color: "#fff", fontSize: "15px", fontWeight: "700",
              cursor: submitting ? "not-allowed" : "pointer",
              boxSizing: "border-box",
            }}>
              {submitting ? "Sending…" : "Send request"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
