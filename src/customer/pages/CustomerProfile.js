import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./CustomerProfile.css";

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

  useEffect(() => {
    let active = true;
    api.get("/profile/me").then(({ user }) => {
      if (!active) return;
      setProfile((current) => ({
        ...current,
        name: user.name || "",
        location: user.location || "",
        bio: user.bio || "",
        avatar: user.profileImage || "",
      }));
    }).catch((error) => toast.error(error.message || "Unable to load profile"));
    return () => { active = false; };
  }, []);

  const handleChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const result = await api.put("/profile", {
        name: profile.name,
        location: profile.location,
        bio: profile.bio,
      });
      setProfile((current) => ({ ...current, ...result.user }));
      setIsEditing(false);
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
    <div className="customer-profile-shell">
      <div className="customer-profile-left">
        <div className="customer-profile-card">
          <div className="customer-profile-hero">
            <img src={profile.avatar} alt={profile.name} className="customer-profile-avatar" />
            <div>
              <p className="customer-profile-role">Customer Account</p>
              {isEditing ? (
                <input
                  className="customer-profile-input"
                  value={profile.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                />
              ) : (
                <h1>{profile.name}</h1>
              )}
              {isEditing ? (
                <input
                  className="customer-profile-input"
                  value={profile.location}
                  onChange={(e) => handleChange("location", e.target.value)}
                />
              ) : (
                <p className="customer-profile-location">{profile.location} · {profile.membership}</p>
              )}
            </div>
          </div>

          <div className="customer-profile-bio-block">
            <p className="customer-profile-label">About</p>
            {isEditing ? (
              <textarea
                className="customer-profile-textarea"
                value={profile.bio}
                onChange={(e) => handleChange("bio", e.target.value)}
              />
            ) : (
              <p className="customer-profile-bio">{profile.bio}</p>
            )}
          </div>

          <div className="customer-profile-actions">
            <button
              className="customer-primary-btn"
              type="button"
              onClick={() => isEditing ? saveProfile() : setIsEditing(true)}
              disabled={saving}
            >
              {saving ? "Saving..." : isEditing ? "Save Profile" : "Edit Profile"}
            </button>
            {isEditing ? (
              <button
                className="customer-secondary-btn"
                type="button"
                onClick={() => {
                  setProfile(initialProfile);
                  setIsEditing(false);
                }}
              >
                Cancel
              </button>
            ) : (
              <button className="customer-secondary-btn" type="button" onClick={handleLogout}>
                Logout
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="customer-profile-right">
        <section className="customer-recommendations-card">
          <div className="customer-recommendations-header">
            <div>
              <p className="customer-profile-label">Tailor highlights</p>
              <h2>My Wardrobe & Recommendations</h2>
            </div>
            <div className="customer-recommendations-header-actions">
              <button
                className="customer-upload-btn"
                type="button"
                onClick={() => setIsUploadModalOpen(true)}
              >
                + Upload Design
              </button>
              <button className="customer-outline-btn" type="button" onClick={() => navigate("/customer/wishlist")}>
                View Wishlist
              </button>
            </div>
          </div>

          <div className="customer-recommendations-grid">
            {uploadedDesigns.map((item) => (
              <article className="customer-recommendation-card" key={item.id}>
                <img src={item.image} alt={item.title} className="customer-recommendation-image" />
                <div className="customer-recommendation-body">
                  <div className="customer-recommendation-topline">
                    <div>
                      <h3>{item.title}</h3>
                      <span className="customer-designer-link">by {item.designer}</span>
                    </div>
                    <span className="customer-recommendation-tag">{item.category}</span>
                  </div>

                  <div className="customer-rating-row">
                    <span className="customer-rating-label">Recommend to others</span>
                    <div className="customer-stars" aria-label={`${item.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <span key={index} className={index < item.rating ? "filled" : ""}>
                          ★
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="customer-review-text">{item.review}</p>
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
                <p className="customer-profile-label">New recommendation</p>
                <h3>Share a design idea</h3>
              </div>
              <button className="customer-upload-modal-close" type="button" onClick={handleModalClose}>
                ×
              </button>
            </div>

            <form className="customer-upload-form" onSubmit={handleUploadSubmit}>
              <label className="customer-upload-dropzone" htmlFor="design-image">
                <span className="customer-upload-dropzone-title">Choose an image</span>
                <span className="customer-upload-dropzone-copy">PNG, JPG, or WEBP from your device</span>
                <input id="design-image" type="file" accept="image/*" onChange={handleFileChange} />
              </label>

              {formData.imagePreview && (
                <img src={formData.imagePreview} alt="Selected design preview" className="customer-upload-preview" />
              )}

              <div className="customer-upload-field">
                <label htmlFor="design-title">Outfit title</label>
                <input
                  id="design-title"
                  className="customer-upload-input"
                  type="text"
                  placeholder="Satin Festive Set"
                  value={formData.title}
                  onChange={(event) => setFormData((prev) => ({ ...prev, title: event.target.value }))}
                />
              </div>

              <div className="customer-upload-field">
                <label htmlFor="design-designer">Designer name</label>
                <input
                  id="design-designer"
                  className="customer-upload-input"
                  type="text"
                  placeholder="Who tailored it?"
                  value={formData.designer}
                  onChange={(event) => setFormData((prev) => ({ ...prev, designer: event.target.value }))}
                />
              </div>

              <div className="customer-upload-field">
                <label>Rating</label>
                <div
                  className="customer-upload-stars"
                  role="radiogroup"
                  aria-label="Select a rating"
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
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="customer-upload-field">
                <label htmlFor="design-review">Recommendation</label>
                <textarea
                  id="design-review"
                  className="customer-upload-textarea"
                  rows="4"
                  placeholder="Share why this design stood out to you..."
                  value={formData.review}
                  onChange={(event) => setFormData((prev) => ({ ...prev, review: event.target.value }))}
                />
              </div>

              <div className="customer-upload-actions">
                <button className="customer-secondary-btn" type="button" onClick={handleModalClose}>
                  Cancel
                </button>
                <button className="customer-primary-btn" type="submit">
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
