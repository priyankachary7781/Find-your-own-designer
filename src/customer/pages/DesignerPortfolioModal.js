import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";

export default function DesignerPortfolioModal({ designer, onClose }) {
  const [details, setDetails] = useState(designer);
  const [requestForm, setRequestForm] = useState({ dressType: "", description: "", fabricDetails: "", targetDeliveryDate: "", trialDate: "" });
  const [referenceFile, setReferenceFile] = useState(null);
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
          image: tailor.user?.profileImage || designer.image,
          rating: tailor.rating || 0,
          tags: [...(tailor.specialization || []), ...(tailor.serviceTypes || [])],
          portfolioImages: tailor.portfolioImages || [],
          reviews: reviews || [],
        });
      })
      .catch((error) => toast.error(error.message || "Unable to load tailor profile"));
    return () => { active = false; };
  }, [designer]);

  const submitRequest = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      let referenceImages = [];
      if (referenceFile) {
        const formData = new FormData();
        formData.append("file", referenceFile);
        const uploaded = await api.post("/upload", formData);
        referenceImages = [uploaded.url];
      }
      await api.post("/orders", { ...requestForm, tailorId: designer.id, referenceImages });
      toast.success("Order request sent");
      setRequestForm({ dressType: "", description: "", fabricDetails: "", targetDeliveryDate: "", trialDate: "" });
      setReferenceFile(null);
    } catch (error) {
      toast.error(error.message || "Unable to send order request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="portfolio-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="portfolio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-modal-title"
      >
        <button
          className="portfolio-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close portfolio"
          autoFocus
        >
          ×
        </button>
        <div className="portfolio-modal-profile">
          {details.image && <img src={details.image} alt="" className="portfolio-modal-avatar" />}
          <div>
            <p className="portfolio-modal-eyebrow">Designer portfolio</p>
            <h2 id="portfolio-modal-title">{details.name}</h2>
            <p className="portfolio-modal-specialty">{details.title}</p>
          </div>
          <span className="portfolio-modal-rating" aria-label={`Rated ${details.rating} out of 5`}>
            ★ {details.rating}
          </span>
        </div>

        <p className="portfolio-modal-bio">{details.bio}</p>

        <div className="portfolio-modal-tags" aria-label="Specialties">
          {details.tags.map((tag) => (
            <span className="designer-tag" key={tag}>{tag}</span>
          ))}
        </div>

        <h3 className="portfolio-modal-section-title">Selected work</h3>
        <div className="portfolio-modal-grid">
          {details.portfolioImages.map((imageUrl, index) => (
            <img
              key={imageUrl}
              src={imageUrl}
              alt={`${details.name} portfolio look ${index + 1}`}
              loading="lazy"
            />
          ))}
        </div>
        {details.reviews?.length > 0 && (
          <section>
            <h3 className="portfolio-modal-section-title">Reviews</h3>
            {details.reviews.map((review) => (
              <p key={review._id}>★ {review.rating} · {review.customer?.name || "Customer"}: {review.comment}</p>
            ))}
          </section>
        )}
        <form onSubmit={submitRequest} style={{ display: "grid", gap: 10, marginTop: 20 }}>
          <h3 className="portfolio-modal-section-title">Request custom work</h3>
          <input required placeholder="Garment type" value={requestForm.dressType} onChange={(event) => setRequestForm({ ...requestForm, dressType: event.target.value })} />
          <textarea placeholder="Design details" value={requestForm.description} onChange={(event) => setRequestForm({ ...requestForm, description: event.target.value })} />
          <input placeholder="Fabric details" value={requestForm.fabricDetails} onChange={(event) => setRequestForm({ ...requestForm, fabricDetails: event.target.value })} />
          <label>Target completion date <input required type="date" value={requestForm.targetDeliveryDate} onChange={(event) => setRequestForm({ ...requestForm, targetDeliveryDate: event.target.value })} /></label>
          <label>Trial date <input type="date" value={requestForm.trialDate} onChange={(event) => setRequestForm({ ...requestForm, trialDate: event.target.value })} /></label>
          <label>Reference image <input type="file" accept="image/*" onChange={(event) => setReferenceFile(event.target.files?.[0] || null)} /></label>
          <button type="submit" disabled={submitting}>{submitting ? "Sending..." : "Send request"}</button>
        </form>
      </section>
    </div>
  );
}