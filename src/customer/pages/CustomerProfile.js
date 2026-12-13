import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl } from "../../utils/imageAsset";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const initialProfile = {
  name: "Asha Kapoor",
  location: "Mumbai, India",
  membership: "Gold Member",
  bio: "I love structured couture, soft drapes, and statement bridal details with a modern edge.",
  avatar:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
};

const recommendations = [
  {
    id: 1,
    title: "Moonlit Bridal Gown",
    designer: "Naina Shah",
    category: "Bridal",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
    rating: 5,
    review: "The embroidery and silhouette felt unforgettable for the evening reception.",
  },
  {
    id: 2,
    title: "Satin Festive Set",
    designer: "Riya Malhotra",
    category: "Festive",
    image:
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80",
    rating: 4,
    review: "Perfect blend of comfort and glamour for a family celebration.",
  },
  {
    id: 3,
    title: "Modern Silk Saree",
    designer: "Meera Joshi",
    category: "Contemporary",
    image:
      "https://images.unsplash.com/photo-1583391733956-6c783764f5d8?auto=format&fit=crop&w=800&q=80",
    rating: 5,
    review: "The drape and color palette felt elevated, polished, and effortless.",
  },
];

const initialUploadForm = {
  title: "",
  designer: "",
  rating: 0,
  review: "",
  imageFile: null,
  imagePreview: "",
};

export default function CustomerProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [uploadedDesigns, setUploadedDesigns] = useState(recommendations);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [formData, setFormData] = useState(initialUploadForm);
  const [hoverRating, setHoverRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [locationCaptured, setLocationCaptured] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/profile/me").then(({ user }) => {
      if (!active) return;
      setProfile((current) => ({
        ...current,
        name: user.name || "",
        location: user.location || "",
        bio: user.bio || "",
        avatar: toImageUrl(user.profileImage),
      }));
    }).catch((error) => toast.error(error.message || "Unable to load profile"));
    return () => { active = false; };
  }, []);

  const handleChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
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

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      event.target.value = "";
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhotoPreview = () => {
    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      let profileImageValue = profile.avatar;
      if (photoFile) {
        const formData = new FormData();
        formData.append("file", photoFile);
        const uploaded = await api.post("/upload", formData);
        profileImageValue = {
          url: uploaded.url,
          publicId: uploaded.publicId,
          format: uploaded.format,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
        };
        if (photoPreview && photoPreview.startsWith("blob:")) {
          URL.revokeObjectURL(photoPreview);
        }
      }

      const result = await api.put("/profile", {
        name: profile.name,
        location: profile.location,
        bio: profile.bio,
        profileImage: profileImageValue,
      });
      setProfile((current) => ({ ...current, ...result.user, avatar: toImageUrl(result.user.profileImage) }));
      setIsEditing(false);
      setPhotoFile(null);
      setPhotoPreview(null);
      toast.success("Profile saved");
    } catch (error) {
      toast.error(error.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate("/auth", { replace: true });
  };

  const handleModalClose = () => {
    setIsUploadModalOpen(false);
    setFormData(initialUploadForm);
    setHoverRating(0);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      imageFile: file,
      imagePreview: URL.createObjectURL(file),
    }));
  };

  const handleUploadSubmit = (event) => {
    event.preventDefault();

    if (!formData.title.trim() || !formData.designer.trim() || !formData.review.trim() || !formData.imageFile) {
      return;
    }

    const newDesign = {
      id: Date.now(),
      title: formData.title.trim(),
      designer: formData.designer.trim(),
      category: "Uploaded",
      image: formData.imagePreview,
      rating: formData.rating,
      review: formData.review.trim(),
    };

    setUploadedDesigns((prev) => [newDesign, ...prev]);
    handleModalClose();
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocationCaptured(true);
        toast.success("Location updated");
      },
      () => toast.error("Unable to access your location")
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: AURA_BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ marginBottom: 24 }}>
          <div className="customer-profile-card" style={{
            background: AURA_CARD, borderRadius: 20, border: `1px solid ${AURA_BORDER}`,
            overflow: "hidden", boxShadow: "0 8px 24px rgba(59,22,95,0.08)",
            padding: 0,
          }}>
            <div className="customer-profile-hero" style={{
              display: "flex", alignItems: "center", gap: 14, padding: "20px",
              position: "relative",
            }}>
              {photoPreview ? (
                <img src={photoPreview} alt={profile.name} className="customer-profile-avatar" style={{
                  width: 56, height: 56, borderRadius: "50%", objectFit: "cover",
                  border: `2px solid ${AURA_PRIMARY}`,
                }} />
              ) : profile.avatar ? (
                <img src={profile.avatar} alt={profile.name} className="customer-profile-avatar" style={{
                  width: 56, height: 56, borderRadius: "50%", objectFit: "cover",
                  border: `2px solid ${AURA_PRIMARY}`,
                }} />
              ) : (
                <div className="customer-profile-avatar" style={{
                  width: 56, height: 56, borderRadius: "50%", background: AURA_PRIMARY,
                  color: "#fff", fontSize: "22px", fontWeight: "800",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {profile.name.charAt(0)}
                </div>
              )}
              {photoFile && (
                <button type="button" onClick={removePhotoPreview} style={{
                  position: 'absolute', top: 12, right: 12,
                  width: 24, height: 24, borderRadius: '50%', border: 'none',
                  background: '#ff4d4d', color: '#fff', cursor: 'pointer', fontSize: '14px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  ×
                </button>
              )}
              <div>
                <p className="customer-profile-role" style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>Customer Account</p>
                {isEditing ? (
                  <input
                    className="customer-profile-input"
                    value={profile.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", height: 44,
                      borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                      background: "#fff", fontSize: "16px", fontWeight: "700", color: AURA_TEXT_DARK,
                      boxSizing: "border-box", outline: "none",
                    }}
                  />
                ) : (
                  <h1 style={{ margin: 0, fontSize: "22px", fontWeight: "800", color: AURA_TEXT_DARK }}>{profile.name}</h1>
                )}
                {isEditing ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: AURA_TEXT_MUTED, marginBottom: 4 }}>Profile Photo</label>
                    <label style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: `1px solid ${AURA_BORDER}`,
                      borderRadius: 8, padding: '6px 10px', fontSize: '13px',
                      color: AURA_PRIMARY, cursor: 'pointer',
                    }}>
                      Change Photo
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} style={{ display: "none" }} disabled={uploadingPhoto} />
                    </label>
                    {uploadingPhoto && <span style={{ fontSize: '11px', color: AURA_PRIMARY, marginTop: 2, display: 'block' }}>Uploading…</span>}
                    {photoFile && (
                      <button type="button" onClick={removePhotoPreview} style={{
                        background: '#ff4d4d', color: '#fff', border: 'none',
                        borderRadius: 6, width: 20, height: 20, fontSize: '12px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                      }}>
                        ×
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="customer-profile-location" style={{ margin: 0, fontSize: "14px", color: AURA_TEXT_MUTED }}>{profile.location} · {profile.membership}</p>
                )}
              </div>
            </div>

            <div className="customer-profile-bio-block" style={{ padding: "0 20px 16px" }}>
              <p className="customer-profile-label" style={{ margin: "0 0 6px", fontSize: "12px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>About</p>
              {isEditing ? (
                <textarea
                  className="customer-profile-textarea"
                  value={profile.bio}
                  onChange={(e) => handleChange("bio", e.target.value)}
                  style={{
                    width: "100%", padding: "10px 14px", minHeight: 96,
                    borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                    boxSizing: "border-box", outline: "none", resize: "vertical",
                  }}
                />
              ) : (
                <p className="customer-profile-bio" style={{ margin: 0, fontSize: "14px", color: AURA_TEXT_MUTED, lineHeight: 1.5 }}>{profile.bio}</p>
              )}
            </div>

            <div className="customer-profile-actions" style={{
              display: "flex", gap: 10, padding: "0 20px 20px",
            }}>
              <button
                className="customer-primary-btn"
                type="button"
                onClick={() => isEditing ? saveProfile() : setIsEditing(true)}
                disabled={saving}
                style={{
                  flex: 1, padding: "12px", borderRadius: 14, border: "none",
                  background: AURA_PRIMARY, color: "#fff",
                  fontSize: "15px", fontWeight: "700", cursor: saving ? "not-allowed" : "pointer",
                  boxSizing: "border-box",
                }}
              >
                {saving ? "Saving…" : isEditing ? "Save Profile" : "Edit Profile"}
              </button>
              {isEditing ? (
                <button
                  className="customer-secondary-btn"
                  type="button"
                  onClick={() => {
                    setProfile(initialProfile);
                    setIsEditing(false);
                    removePhotoPreview();
                  }}
                  style={{
                    flex: 1, padding: "12px", borderRadius: 14, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", color: AURA_TEXT_DARK,
                    fontSize: "15px", fontWeight: "700", cursor: "pointer",
                    boxSizing: "border-box",
                  }}
                >
                  Cancel
                </button>
              ) : (
                <button className="customer-secondary-btn" type="button" onClick={handleLogout} style={{
                  flex: 1, padding: "12px", borderRadius: 14, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", color: AURA_TEXT_DARK,
                  fontSize: "15px", fontWeight: "700", cursor: "pointer",
                  boxSizing: "border-box",
                }}>
                  Logout
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="customer-profile-right" style={{ marginBottom: 40 }}>
          <section className="customer-recommendations-card" style={{
            background: AURA_CARD, borderRadius: 20, border: `1px solid ${AURA_BORDER}`,
            overflow: "hidden", boxShadow: "0 8px 24px rgba(59,22,95,0.08)",
          }}>
            <div className="customer-recommendations-header" style={{ padding: "20px 20px 16px" }}>
              <div>
                <p className="customer-profile-label" style={{ margin: "0 0 6px", fontSize: "12px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>Tailor highlights</p>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: AURA_TEXT_DARK }}>My Wardrobe & Recommendations</h2>
              </div>
              <div className="customer-recommendations-header-actions" style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button
                  className="customer-upload-btn"
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 16px", borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", color: AURA_PRIMARY,
                    fontSize: "13px", fontWeight: "700", cursor: "pointer", boxSizing: "border-box",
                  }}
                >
                  + Upload Design
                </button>
                <button className="customer-outline-btn" type="button" onClick={() => navigate("/customer/wishlist")} style={{
                  flex: 1, padding: "10px 16px", borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", color: AURA_TEXT_DARK,
                  fontSize: "13px", fontWeight: "700", cursor: "pointer", boxSizing: "border-box",
                }}>
                  View Wishlist
                </button>
              </div>
            </div>

            <div className="customer-recommendations-grid" style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px', padding: "0 20px 20px",
            }}>
              {uploadedDesigns.map((item) => (
                <article className="customer-recommendation-card" key={item.id} style={{
                  background: "#fff", borderRadius: 16, border: `1px solid ${AURA_BORDER}`,
                  overflow: "hidden", display: "flex", flexDirection: "column",
                }}>
                  <div style={{ position: "relative", aspectRatio: "4 / 5", background: "#f5f2fa", overflow: "hidden" }}>
                    <img src={item.image} alt={item.title} className="customer-recommendation-image" style={{
                      width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                      display: "block",
                    }} />
                  </div>
                  <div className="customer-recommendation-body" style={{ padding: 14 }}>
                    <div className="customer-recommendation-topline" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                      <div>
                        <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: "700", color: AURA_TEXT_DARK }}>{item.title}</h3>
                        <span className="customer-designer-link" style={{ fontSize: "13px", color: AURA_PRIMARY, fontWeight: "600" }}>by {item.designer}</span>
                      </div>
                      <span className="customer-recommendation-tag" style={{
                        display: "inline-flex", padding: "4px 10px", borderRadius: 999,
                        background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                      }}>
                        {item.category}
                      </span>
                    </div>

                    <div className="customer-rating-row" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                      <span className="customer-rating-label" style={{ fontSize: "12px", fontWeight: "600", color: AURA_TEXT_MUTED }}>Recommend to others</span>
                      <div className="customer-stars" aria-label={`${item.rating} out of 5 stars`} style={{ display: "flex", gap: 2 }}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <span key={index} className={index < item.rating ? "filled" : ""} style={{
                            color: index < item.rating ? AURA_PRIMARY : "#d4c4e8", fontSize: "16px",
                          }}>
                            ★
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="customer-review-text" style={{ margin: 0, fontSize: "13px", color: AURA_TEXT_MUTED, lineHeight: 1.5 }}>{item.review}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {isUploadModalOpen && (
          <div className="customer-upload-modal-backdrop" style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 1000,
          }} onClick={handleModalClose}>
            <div className="customer-upload-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} style={{
              background: "#fff", borderRadius: 20, width: "min(92vw, 460px)",
              maxHeight: "85vh", overflow: "auto", display: "flex", flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
              border: `1px solid ${AURA_BORDER}`,
            }}>
              <div className="customer-upload-modal-header" style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 12px",
              }}>
                <div>
                  <p className="customer-profile-label" style={{ margin: "0 0 4px", fontSize: "12px", fontWeight: "700", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>New recommendation</p>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: AURA_TEXT_DARK }}>Share a design idea</h3>
                </div>
                <button className="customer-upload-modal-close" type="button" onClick={handleModalClose} style={{
                  width: 32, height: 32, borderRadius: "50%", border: `1px solid ${AURA_BORDER}`,
                  background: "#fff", cursor: "pointer", fontSize: "20px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  ×
                </button>
              </div>

              <form className="customer-upload-form" onSubmit={handleUploadSubmit} style={{ padding: "0 20px 20px" }}>
                <label className="customer-upload-dropzone" htmlFor="design-image" style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  padding: "16px", borderRadius: 14, border: `2px dashed ${AURA_BORDER}`,
                  background: "#faf8fd", cursor: "pointer", marginBottom: 16,
                }}>
                  <span className="customer-upload-dropzone-title" style={{ fontSize: "14px", fontWeight: "700", color: AURA_TEXT_DARK }}>Choose an image</span>
                  <span className="customer-upload-dropzone-copy" style={{ fontSize: "13px", color: AURA_TEXT_MUTED }}>PNG, JPG, or WEBP from your device</span>
                  <input id="design-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} style={{ display: "none" }} />
                </label>

                {formData.imagePreview && (
                  <img src={formData.imagePreview} alt="Selected design preview" className="customer-upload-preview" style={{
                    width: "100%", aspectRatio: "4 / 5", objectFit: "cover", objectPosition: "top center",
                    borderRadius: 16, marginBottom: 16,
                  }} />
                )}

                <div className="customer-upload-field" style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                  <label htmlFor="design-title" style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Outfit title</label>
                  <input
                    id="design-title"
                    className="customer-upload-input"
                    type="text"
                    placeholder="Satin Festive Set"
                    value={formData.title}
                    onChange={(event) => setFormData((prev) => ({ ...prev, title: event.target.value }))}
                    style={{
                      width: "100%", padding: "10px 14px", height: 44,
                      borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                      background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                      boxSizing: "border-box", outline: "none",
                    }}
                  />
                </div>

                <div className="customer-upload-field" style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                  <label htmlFor="design-designer" style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Designer name</label>
                  <input
                    id="design-designer"
                    className="customer-upload-input"
                    type="text"
                    placeholder="Who tailored it?"
                    value={formData.designer}
                    onChange={(event) => setFormData((prev) => ({ ...prev, designer: event.target.value }))}
                    style={{
                      width: "100%", padding: "10px 14px", height: 44,
                      borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                      background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                      boxSizing: "border-box", outline: "none",
                    }}
                  />
                </div>

                <div className="customer-upload-field" style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                  <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Rating</label>
                  <div
                    className="customer-upload-stars"
                    role="radiogroup"
                    aria-label="Select a rating"
                    style={{ display: "flex", gap: 4 }}
                  >
                    {Array.from({ length: 5 }, (_, index) => {
                      const starValue = index + 1;
                      const isActive = starValue <= (hoverRating || formData.rating);
                      return (
                        <button
                          key={starValue}
                          type="button"
                          className={`customer-upload-star-button ${isActive ? "active" : ""}`}
                          onMouseEnter={() => setHoverRating(starValue)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setFormData((prev) => ({ ...prev, rating: starValue }))}
                          style={{
                            width: 32, height: 32, borderRadius: 8, border: "none",
                            background: isActive ? AURA_PRIMARY : "#fff",
                            color: isActive ? "#fff" : "#d4c4e8",
                            fontSize: "16px", cursor: "pointer", display: "flex",
                            alignItems: "center", justifyContent: "center",
                          }}
                        >
                          ★
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="customer-upload-field" style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20 }}>
                  <label htmlFor="design-review" style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Recommendation</label>
                  <textarea
                    id="design-review"
                    className="customer-upload-textarea"
                    rows="4"
                    placeholder="Share why this design stood out to you..."
                    value={formData.review}
                    onChange={(event) => setFormData((prev) => ({ ...prev, review: event.target.value }))}
                    style={{
                      width: "100%", padding: "10px 14px", minHeight: 96,
                      borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                      background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                      boxSizing: "border-box", outline: "none", resize: "vertical",
                    }}
                  />
                </div>

                <div className="customer-upload-actions" style={{ display: "flex", gap: 10 }}>
                  <button className="customer-secondary-btn" type="button" onClick={handleModalClose} style={{
                    flex: 1, padding: "12px", borderRadius: 14, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", color: AURA_TEXT_DARK,
                    fontSize: "15px", fontWeight: "700", cursor: "pointer",
                    boxSizing: "border-box",
                  }}>
                    Cancel
                  </button>
                  <button className="customer-primary-btn" type="submit" style={{
                    flex: 1, padding: "12px", borderRadius: 14, border: "none",
                    background: AURA_PRIMARY, color: "#fff",
                    fontSize: "15px", fontWeight: "700", cursor: "pointer",
                    boxSizing: "border-box",
                  }}>
                    Submit Design
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
