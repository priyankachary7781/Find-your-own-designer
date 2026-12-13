import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl, getPublicId, isCloudinaryAsset, normalizeImageArray } from "../../utils/imageAsset";
import DesignerPortfolioModal from "../../customer/pages/DesignerPortfolioModal";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function Profile({ user = { name: "Tanvi Mehra", location: "Mumbai", expertise: ["Silk", "Suits", "Alterations", "Bridal", "Custom Drapes"] } }) {
  const navigate = useNavigate();
  const uploadInput = useRef(null);

  const { id: urlId } = useParams();
  const loggedInUser = JSON.parse(localStorage.getItem("authUser") || "{}");
  const loggedInUserId = loggedInUser.id;
  const isOwnProfile = !urlId || urlId === loggedInUserId;
  const [viewedUser, setViewedUser] = useState(null);
  const displayUser = viewedUser || user;

  const [portfolioImages, setPortfolioImages] = useState(() => normalizeImageArray(displayUser.portfolioImages));
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(new Set());
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    setPortfolioImages(() => normalizeImageArray(displayUser.portfolioImages));
  }, [displayUser.portfolioImages]);

  useEffect(() => {
    if (urlId && urlId !== loggedInUserId) {
      api.get(`/tailors/${urlId}`)
        .then(({ tailor }) => {
          setViewedUser({
            id: tailor.user?._id || tailor.user?.id || urlId,
            name: tailor.businessName || tailor.user?.name || "",
            profileImage: toImageUrl(tailor.user?.profileImage),
            bio: tailor.bio || "",
            location: tailor.location || "",
            specialization: tailor.specialization || [],
            capabilities: tailor.serviceTypes || [],
            portfolioImages: normalizeImageArray(tailor.portfolioImages),
            rating: tailor.rating || 0,
            reviewCount: tailor.reviewCount || 0,
            coordinates: tailor.coordinates,
          });
        })
        .catch(() => setViewedUser(null));
    } else {
      setViewedUser(null);
    }
  }, [urlId, loggedInUserId]);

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

  const handlePortfolioUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      toast.error(error);
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploaded = await api.post("/upload", formData);
      const asset = {
        url: uploaded.url,
        publicId: uploaded.publicId,
        format: uploaded.format,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
      };
      const updatedImages = [...portfolioImages, asset];
      await api.put("/profile", { portfolioImages: updatedImages });
      setPortfolioImages(updatedImages);
      toast.success("Portfolio image added");
    } catch (error) {
      toast.error(error.message || "Unable to upload portfolio image");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleDeletePortfolioImage = async (publicId, index) => {
    if (!publicId) return;
    if (!window.confirm("Remove this portfolio image?")) return;

    setDeleting((prev) => new Set(prev).add(index));
    try {
      await api.delete("/upload", { data: { publicId } });
      setPortfolioImages((current) => current.filter((_, i) => i !== index));
      toast.success("Portfolio image removed");
    } catch (error) {
      toast.error(error.message || "Unable to remove portfolio image");
    } finally {
      setDeleting((prev) => { const next = new Set(prev); next.delete(index); return next; });
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate("/auth", { replace: true });
  };

  const handleRequestStitch = () => {
    setRequestModalOpen(true);
  };

  const designerForModal = {
    id: displayUser.id,
    name: displayUser.name,
    image: toImageUrl(displayUser.profileImage),
    title: (displayUser.specialization || displayUser.capabilities || []).join(" · ") || "Custom tailoring",
    bio: displayUser.bio || "",
    tags: [...(displayUser.specialization || []), ...(displayUser.serviceTypes || [])],
    portfolioImages: normalizeImageArray(displayUser.portfolioImages).map((img) => toImageUrl(img)),
    location: displayUser.location || "",
    rating: displayUser.rating || 0,
  };

  return (
    <div style={{ minHeight: "100vh", background: AURA_BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div></div>
          <button className="logout-button" type="button" onClick={handleLogout} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 16px", height: 44, borderRadius: 12,
            border: `1px solid ${AURA_BORDER}`, background: "#fff",
            color: AURA_TEXT_DARK, fontSize: "14px", fontWeight: "600",
            cursor: "pointer", boxSizing: "border-box", marginLeft: "auto",
          }}>
            Logout
          </button>
        </div>

        <div className="profile-header" style={{ marginBottom: 24 }}>
          <div className="profile-picture-card" style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="profile-picture" style={{
              width: 60, height: 60, borderRadius: "50%", background: AURA_PRIMARY,
              color: "#fff", fontSize: "24px", fontWeight: "800",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {displayUser.name.charAt(0)}
            </div>
          </div>

          <div className="profile-details" style={{ marginTop: 12 }}>
            <div>
              <h1 style={{ margin: "0 0 4px", fontSize: "24px", fontWeight: "800", color: AURA_TEXT_DARK }}>{displayUser.name}</h1>
              <p className="profile-bio" style={{ margin: 0, fontSize: "14px", color: AURA_TEXT_MUTED, lineHeight: 1.5 }}>
                {displayUser.bio || "Add a short introduction to your tailoring work."}
              </p>
            </div>

            <div className="profile-meta" style={{ display: "flex", gap: 14, marginTop: 12 }}>
              <div className="meta-pill" style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "6px 12px", borderRadius: 10, background: "#fff",
                border: `1px solid ${AURA_BORDER}`, fontSize: "13px", color: AURA_TEXT_DARK,
              }}>
                📍 {displayUser.location}
              </div>
              <div className="meta-pill" style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "6px 12px", borderRadius: 10, background: "#fff",
                border: `1px solid ${AURA_BORDER}`, fontSize: "13px", color: AURA_TEXT_DARK,
              }}>
                <span className="rating">⭐ {displayUser.rating || 0}</span> ({displayUser.reviewCount || 0})
              </div>
            </div>

            <div className="specialty-tags" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
              {(displayUser.specialization || displayUser.capabilities || []).map((tag) => (
                <div key={tag} className="specialty-tag" style={{
                  display: "inline-block", padding: "4px 10px", borderRadius: 999,
                  background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                }}>
                  {tag}
                </div>
              ))}
            </div>

            <div className="profile-actions" style={{ display: "flex", gap: 10, marginTop: 16 }}>
              {isOwnProfile ? (
                <>
                  <button className="edit-profile-btn" onClick={() => navigate('/edit-profile')} style={{
                    padding: "8px 16px", borderRadius: 8, border: `1px solid ${AURA_PRIMARY}`,
                    background: AURA_PRIMARY, color: "#fff", fontSize: "14px", fontWeight: "700",
                    cursor: "pointer", boxSizing: "border-box",
                  }}>
                    Edit Profile
                  </button>
                  <button className="secondary-button" onClick={() => navigate('/my-orders')} style={{
                    padding: "8px 16px", borderRadius: 8, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", color: AURA_TEXT_DARK, fontSize: "14px", fontWeight: "700",
                    cursor: "pointer", boxSizing: "border-box",
                  }}>
                    My Orders
                  </button>
                </>
              ) : (
                <button className="secondary-button" onClick={handleRequestStitch} style={{
                  padding: "8px 16px", borderRadius: 8, border: `1px solid ${AURA_PRIMARY}`,
                  background: AURA_PRIMARY, color: "#fff", fontSize: "14px", fontWeight: "700",
                  cursor: "pointer", boxSizing: "border-box",
                }}>
                  Request Custom Stitch
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="stats-row" style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          <div className="stat-card" style={{
            flex: 1, padding: "16px", borderRadius: 16, background: "#fff",
            border: `1px solid ${AURA_BORDER}`, textAlign: "center",
          }}>
            <strong style={{ fontSize: "20px", color: AURA_TEXT_DARK }}>{portfolioImages.length}</strong>
            <span style={{ display: "block", fontSize: "12px", color: AURA_TEXT_MUTED, marginTop: 4 }}>Portfolio Items</span>
          </div>
          <div className="stat-card" style={{
            flex: 1, padding: "16px", borderRadius: 16, background: "#fff",
            border: `1px solid ${AURA_BORDER}`, textAlign: "center",
          }}>
            <strong style={{ fontSize: "20px", color: AURA_TEXT_DARK }}>210</strong>
            <span style={{ display: "block", fontSize: "12px", color: AURA_TEXT_MUTED, marginTop: 4 }}>Orders Accepted</span>
          </div>
        </div>

        <section className="designs-section">
          <div className="designs-header" style={{ marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: AURA_TEXT_DARK }}>Designs</h2>
          </div>

          <div className="designs-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            <div className="upload-card" style={{
              gridColumn: "1 / -1", borderRadius: 16, background: "#fff",
              border: `2px dashed ${AURA_BORDER}`, padding: "20px",
              textAlign: "center", cursor: "pointer", transition: "all 0.2s",
            }}>
              <button className="upload-button" type="button" onClick={() => uploadInput.current?.click()} disabled={uploading} style={{
                display: "flex", alignItems: "center", gap: 8,
                background: "none", border: "none", color: AURA_PRIMARY,
                fontSize: "14px", fontWeight: "700", cursor: uploading ? "not-allowed" : "pointer",
                padding: 0,
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>add</span>
                {uploading ? "Uploading…" : "Upload New Design"}
              </button>
              <input ref={uploadInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePortfolioUpload} hidden />
            </div>

            {portfolioImages.map((image, index) => {
              const imageUrl = toImageUrl(image);
              const publicId = getPublicId(image);
              const canDelete = isOwnProfile && isCloudinaryAsset(image);
              return (
                <div key={imageUrl || index} className="design-card" style={{
                  position: "relative", aspectRatio: "4 / 5", borderRadius: 16, overflow: "hidden", background: "#f5f2fa",
                }}>
                  <img src={imageUrl} alt={`Portfolio item ${index + 1}`} style={{
                    width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                    display: "block",
                  }} />
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeletePortfolioImage(publicId, index)}
                      disabled={deleting.has(index)}
                      aria-label={`Remove portfolio item ${index + 1}`}
                      style={{
                        position: "absolute", top: 8, right: 8,
                        width: 28, height: 28, borderRadius: "50%", border: "none",
                        background: "rgba(255,255,255,0.8)", color: AURA_TEXT_DARK,
                        cursor: deleting.has(index) ? "not-allowed" : "pointer",
                        fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
                      }}
                    >
                      ×
                    </button>
                  )}
                  <div className="design-overlay" style={{
                    position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)",
                    display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 12,
                  }}>
                    <div className="overlay-top" style={{
                      background: "rgba(255,255,255,0.85)", color: AURA_TEXT_DARK,
                      padding: "6px 12px", borderRadius: 8, fontSize: "12px", fontWeight: "700",
                    }}>
                      Portfolio item {index + 1}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {requestModalOpen && !isOwnProfile && (
        <DesignerPortfolioModal
          designer={designerForModal}
          onClose={() => setRequestModalOpen(false)}
        />
      )}
    </div>
  );
}
