import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./Profile.css";

export default function Profile({ user = { name: "Tanvi Mehra", location: "Mumbai", expertise: ["Silk", "Suits", "Alterations", "Bridal", "Custom Drapes"] } }) {
  const navigate = useNavigate();
  const uploadInput = useRef(null);
  const [portfolioImages, setPortfolioImages] = useState(user.portfolioImages || []);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setPortfolioImages(user.portfolioImages || []);
  }, [user.portfolioImages]);

  const handlePortfolioUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploaded = await api.post("/upload", formData);
      const updatedImages = [...portfolioImages, uploaded.url];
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

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate("/auth", { replace: true });
  };

  return (
    <div className="profile-shell">
      <button className="logout-button" type="button" onClick={handleLogout}>
        Logout
      </button>

      <div className="profile-header">
        <div className="profile-picture-card">
          <div className="profile-picture">{user.name.charAt(0)}</div>
          <button className="edit-avatar-btn">
            <span className="material-symbols-outlined">edit</span>
            Edit
          </button>
        </div>

        <div className="profile-details">
          <div>
            <h1>{user.name}</h1>
            <p className="profile-bio">
              {user.bio || "Add a short introduction to your tailoring work."}
            </p>
          </div>

          <div className="profile-meta">
            <div className="meta-pill">Location: {user.location}</div>
            <div className="meta-pill"><span className="rating">⭐ {user.rating || 0} ({user.reviewCount || 0})</span></div>
          </div>

          <div className="specialty-tags">
            {(user.specialization || user.capabilities || []).map((tag) => (
              <div key={tag} className="specialty-tag">
                {tag}
              </div>
            ))}
          </div>

          <div className="profile-actions">
            <button className="edit-profile-btn" onClick={() => navigate('/edit-profile')}>Edit Profile</button>
            <button className="secondary-button" onClick={() => navigate('/my-orders')}>My Orders</button>
          </div>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <strong>84</strong>
          <span>Total Posts</span>
        </div>
        <div className="stat-card">
          <strong>210</strong>
          <span>Orders Accepted</span>
        </div>
      </div>

      <section className="designs-section">
        <div className="designs-header">
          <h2>Designs</h2>
        </div>

        <div className="designs-grid">
          <div className="upload-card">
            <button className="upload-button" type="button" onClick={() => uploadInput.current?.click()} disabled={uploading}>
              <span className="material-symbols-outlined">add</span>
              {uploading ? "Uploading..." : "Upload New Design"}
            </button>
            <input ref={uploadInput} type="file" accept="image/*" onChange={handlePortfolioUpload} hidden />
          </div>

          {portfolioImages.map((image, index) => (
            <div key={image} className="design-card">
              <img src={image} alt={`Portfolio item ${index + 1}`} />
              <div className="design-overlay">
                <div className="overlay-top">Portfolio item {index + 1}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
