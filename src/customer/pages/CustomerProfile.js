import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { logout } from "../../auth/authSession";
import { toImageUrl } from "../../utils/imageAsset";
import "./CustomerProfile.css";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const recommendations = [
  {
    id: 1,
    title: "Moonlit Bridal Gown",
    designer: "Naina Shah",
    category: "Bridal",
    image: "",
    rating: 5,
    review: "The embroidery and silhouette felt unforgettable for the evening reception.",
  },
  {
    id: 2,
    title: "Satin Festive Set",
    designer: "Riya Malhotra",
    category: "Festive",
    image: "",
    rating: 4,
    review: "Perfect blend of comfort and glamour for a family celebration.",
  },
  {
    id: 3,
    title: "Modern Silk Saree",
    designer: "Meera Joshi",
    category: "Contemporary",
    image: "",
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
  const [profile, setProfile] = useState({
    name: "Asha Kapoor",
    location: "Mumbai, India",
    membership: "Gold Member",
    bio: "I love structured couture, soft drapes, and statement bridal details with a modern edge.",
    avatar: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [uploadedDesigns, setUploadedDesigns] = useState(recommendations);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [formData, setFormData] = useState(initialUploadForm);
  const [hoverRating, setHoverRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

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
      // Only upload + send a new profile image when the user picked one;
      // echoing the loaded avatar back can trigger backend deletion of the
      // stored asset (URL string vs asset object mismatch).
      let uploadedProfileImage;
      if (photoFile) {
        const formData = new FormData();
        formData.append("file", photoFile);
        const uploaded = await api.post("/upload", formData);
        uploadedProfileImage = {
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
        ...(uploadedProfileImage ? { profileImage: uploadedProfileImage } : {}),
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
    logout();
    navigate("/login", { replace: true });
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

  return (
    <div className="customer-profile">
      <div className="customer-profile-header">
        <div className="customer-profile-header-content">
          <h1 className="customer-profile-title">My Profile</h1>
          <p className="customer-profile-subtitle">Manage your account details and saved designs.</p>
        </div>
        <button type="button" className="customer-profile-btn customer-profile-btn--logout" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="customer-profile-container">
        <section className="customer-profile-card">
          <div className="customer-profile-hero">
            {photoPreview ? (
              <img src={photoPreview} alt={profile.name} className="customer-profile-avatar" />
            ) : profile.avatar ? (
              <img src={profile.avatar} alt={profile.name} className="customer-profile-avatar" onError={() => handleChange("avatar", "")} />
            ) : (
              <div className="customer-profile-avatar customer-profile-avatar--empty">
                {profile.name.charAt(0)}
              </div>
            )}
            {photoFile && (
              <button type="button" onClick={removePhotoPreview} className="customer-profile-avatar-remove">
                ✕
              </button>
            )}
            <div className="customer-profile-info">
              <p className="customer-profile-role">Customer Account</p>
              {isEditing ? (
                <input
                  className="customer-profile-name-input"
                  value={profile.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  autoFocus
                />
              ) : (
                <h2 className="customer-profile-name">{profile.name}</h2>
              )}
              {isEditing ? (
                <div className="customer-profile-photo-upload">
                  <label className="customer-profile-photo-label">
                    Change Photo
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="customer-profile-file-input" />
                  </label>
                  {photoFile && (
                    <button type="button" onClick={removePhotoPreview} className="customer-profile-remove-preview">
                      ×
                    </button>
                  )}
                </div>
              ) : (
                <p className="customer-profile-location">{profile.location} &middot; {profile.membership}</p>
              )}
            </div>
          </div>

          <div className="customer-profile-bio-section">
            <p className="customer-profile-section-label">About</p>
            {isEditing ? (
              <textarea
                className="customer-profile-bio-input"
                value={profile.bio}
                onChange={(e) => handleChange("bio", e.target.value)}
              />
            ) : (
              <p className="customer-profile-bio">{profile.bio}</p>
            )}
          </div>

          <div className="customer-profile-actions">
            <button
              type="button"
              className="customer-profile-btn customer-profile-btn--primary"
              onClick={() => isEditing ? saveProfile() : setIsEditing(true)}
              disabled={saving}
            >
              {saving ? "Saving&hellip;" : isEditing ? "Save Profile" : "Edit Profile"}
            </button>
            {isEditing ? (
              <button type="button" className="customer-profile-btn customer-profile-btn--secondary" onClick={() => {
                setProfile({
                  name: "Asha Kapoor",
                  location: "Mumbai, India",
                  membership: "Gold Member",
                  bio: "I love structured couture, soft drapes, and statement bridal details with a modern edge.",
                  avatar: "",
                });
                setIsEditing(false);
                removePhotoPreview();
              }}>
                Cancel
              </button>
            ) : null}
          </div>
        </section>

        <section className="customer-profile-recommendations">
          <div className="customer-profile-section-header">
            <div>
              <p className="customer-profile-section-label">Tailor Highlights</p>
              <h2 className="customer-profile-section-title">My Wardrobe &amp; Recommendations</h2>
            </div>
            <div className="customer-profile-section-actions">
              <button type="button" className="customer-profile-btn customer-profile-btn--outline" onClick={() => setIsUploadModalOpen(true)}>
                + Upload Design
              </button>
              <button type="button" className="customer-profile-btn customer-profile-btn--secondary" onClick={() => navigate("/customer/wishlist")}>
                View Wishlist
              </button>
            </div>
          </div>

          <div className="customer-profile-recommendations-grid">
            {uploadedDesigns.map((item) => (
              <article key={item.id} className="customer-profile-recommendation-card">
                <div className="customer-profile-recommendation-image-wrap">
                  {item.image ? (
                    <img src={item.image} alt={item.title} className="customer-profile-recommendation-image" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  ) : (
                    <div className="customer-profile-recommendation-image customer-profile-recommendation-image--placeholder" aria-hidden="true">
                      <span>{(item.title || "?").charAt(0)}</span>
                    </div>
                  )}
                </div>
                <div className="customer-profile-recommendation-body">
                  <div className="customer-profile-recommendation-topline">
                    <div>
                      <h3 className="customer-profile-recommendation-title">{item.title}</h3>
                      <span className="customer-profile-recommendation-designer">by {item.designer}</span>
                    </div>
                    <span className="customer-profile-recommendation-tag">{item.category}</span>
                  </div>
                  <div className="customer-profile-rating-row">
                    <span className="customer-profile-rating-label">Recommend to others</span>
                    <div className="customer-profile-stars" aria-label={`${item.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <span key={index} className={`customer-profile-star ${index < item.rating ? "customer-profile-star--filled" : ""}`}>
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="customer-profile-review-text">{item.review}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {isUploadModalOpen && (
        <div className="customer-upload-modal-backdrop" onClick={handleModalClose}>
          <div className="customer-upload-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="customer-upload-modal-header">
              <div>
                <p className="customer-profile-section-label">New Recommendation</p>
                <h3 className="customer-profile-section-title">Share a Design Idea</h3>
              </div>
              <button type="button" className="customer-upload-modal-close" onClick={handleModalClose}>
                ✕
              </button>
            </div>

            <form className="customer-upload-form" onSubmit={handleUploadSubmit}>
              <label className="customer-upload-dropzone" htmlFor="design-image">
                <span className="customer-upload-dropzone-title">Choose an image</span>
                <span className="customer-upload-dropzone-copy">PNG, JPG, or WEBP from your device</span>
                <input id="design-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="customer-upload-file-input" />
              </label>

              {formData.imagePreview && (
                <img src={formData.imagePreview} alt="Selected design preview" className="customer-upload-preview" />
              )}

              <div className="customer-upload-field">
                <label htmlFor="design-title" className="customer-upload-field-label">Outfit Title</label>
                <input
                  id="design-title"
                  type="text"
                  placeholder="Satin Festive Set"
                  value={formData.title}
                  onChange={(event) => setFormData((prev) => ({ ...prev, title: event.target.value }))}
                  className="customer-upload-input"
                />
              </div>

              <div className="customer-upload-field">
                <label htmlFor="design-designer" className="customer-upload-field-label">Designer Name</label>
                <input
                  id="design-designer"
                  type="text"
                  placeholder="Who tailored it?"
                  value={formData.designer}
                  onChange={(event) => setFormData((prev) => ({ ...prev, designer: event.target.value }))}
                  className="customer-upload-input"
                />
              </div>

              <div className="customer-upload-field">
                <label className="customer-upload-field-label">Rating</label>
                <div className="customer-upload-stars" role="radiogroup" aria-label="Select a rating">
                  {Array.from({ length: 5 }, (_, index) => {
                    const starValue = index + 1;
                    const isActive = starValue <= (hoverRating || formData.rating);
                    return (
                      <button
                        key={starValue}
                        type="button"
                        className={`customer-upload-star ${isActive ? "customer-upload-star--active" : ""}`}
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setFormData((prev) => ({ ...prev, rating: starValue }))}
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="customer-upload-field">
                <label htmlFor="design-review" className="customer-upload-field-label">Recommendation</label>
                <textarea
                  id="design-review"
                  rows="4"
                  placeholder="Share why this design stood out to you&hellip;"
                  value={formData.review}
                  onChange={(event) => setFormData((prev) => ({ ...prev, review: event.target.value }))}
                  className="customer-upload-textarea"
                />
              </div>

              <div className="customer-upload-actions">
                <button type="button" className="customer-profile-btn customer-profile-btn--secondary" onClick={handleModalClose}>
                  Cancel
                </button>
                <button type="submit" className="customer-profile-btn customer-profile-btn--primary">
                  Submit Design
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}