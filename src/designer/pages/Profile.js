import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { logout } from "../../auth/authSession";
import { toImageUrl, getPublicId, isCloudinaryAsset, normalizeImageArray } from "../../utils/imageAsset";
import DesignerPortfolioModal from "../../customer/pages/DesignerPortfolioModal";
import "./Profile.css";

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
  const [deleting, setDeleting] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [pendingUpload, setPendingUpload] = useState(null);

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

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      event.target.value = "";
      return;
    }
    setPendingUpload({ file, previewUrl: URL.createObjectURL(file) });
    event.target.value = "";
  };

  const cancelPendingUpload = () => {
    if (pendingUpload?.previewUrl) {
      URL.revokeObjectURL(pendingUpload.previewUrl);
    }
    setPendingUpload(null);
  };

  const handlePortfolioUpload = async () => {
    if (!pendingUpload) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", pendingUpload.file);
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
      cancelPendingUpload();
      toast.success("Portfolio image added");
    } catch (error) {
      toast.error(error.message || "Unable to upload portfolio image");
    } finally {
      setUploading(false);
    }
  };

  const openDeleteConfirm = (publicId, imageUrl) => {
    setDeleteTarget({ publicId, imageUrl });
    setDeleteConfirmOpen(true);
  };

  const closeDeleteConfirm = () => {
    setDeleteConfirmOpen(false);
    setDeleteTarget(null);
  };

  const handleDeletePortfolioImage = async () => {
    if (!deleteTarget) return;
    const { publicId, imageUrl } = deleteTarget;
    setDeleting(imageUrl);
    try {
      await api.delete("/upload", { body: JSON.stringify({ publicId }) });
      const updatedImages = portfolioImages.filter((img) => toImageUrl(img) !== imageUrl);
      await api.put("/profile", { portfolioImages: updatedImages });
      setPortfolioImages(updatedImages);
      toast.success("Portfolio image removed");
    } catch (error) {
      toast.error(error.message || "Unable to remove portfolio image");
    } finally {
      setDeleting(null);
      closeDeleteConfirm();
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleRequestStitch = () => {
    setRequestModalOpen(true);
  };

  const openPreview = (imageUrl) => {
    setPreviewImage(imageUrl);
    setPreviewOpen(true);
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
    <div className="designer-profile">
      <div className="profile-page-header">
        <div className="profile-page-header-left">
          <h1 className="profile-page-title">{isOwnProfile ? "My Portfolio" : `${displayUser.name}'s Portfolio`}</h1>
        </div>
        {isOwnProfile && (
          <button type="button" className="profile-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>

      <section className="profile-header-section">
        <div className="profile-header-content">
          <div className="profile-photo-wrapper">
            {toImageUrl(displayUser.profileImage) ? (
              <img src={toImageUrl(displayUser.profileImage)} alt={displayUser.name} className="profile-photo" onError={(event) => { event.currentTarget.style.display = "none"; }} />
            ) : (
              <div className="profile-photo profile-photo--placeholder">{displayUser.name.charAt(0)}</div>
            )}
          </div>

          <div className="profile-info">
            <h1 className="profile-name">{displayUser.name}</h1>
            {(displayUser.specialization || displayUser.capabilities || []).length > 0 && (
              <div className="profile-specialization">
                {(displayUser.specialization || displayUser.capabilities || []).map((tag) => (
                  <span key={tag} className="specialty-tag">{tag}</span>
                ))}
              </div>
            )}
            <div className="profile-meta">
              {displayUser.location && (
                <span className="meta-item">
                  <span className="meta-label">Location</span>
                  <span className="meta-value">{displayUser.location}</span>
                </span>
              )}
              {displayUser.rating && (
                <span className="meta-item">
                  <span className="meta-label">Rating</span>
                  <span className="meta-value">&#9733; {displayUser.rating}</span>
                </span>
              )}
              {displayUser.reviewCount && (
                <span className="meta-item">
                  <span className="meta-label">Reviews</span>
                  <span className="meta-value">({displayUser.reviewCount})</span>
                </span>
              )}
            </div>
            {displayUser.bio && (
              <p className="profile-bio">{displayUser.bio}</p>
            )}
            <div className="profile-actions">
              {isOwnProfile ? (
                <>
                  <button type="button" className="profile-btn profile-btn--primary" onClick={() => navigate("/edit-profile")}>
                    Edit Profile
                  </button>
                  <button type="button" className="profile-btn profile-btn--secondary" onClick={() => navigate("/my-orders")}>
                    My Orders
                  </button>
                </>
              ) : (
                <button type="button" className="profile-btn profile-btn--primary" onClick={handleRequestStitch}>
                  Request Custom Stitch
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="profile-stats">
        <div className="stat-card">
          <span className="stat-value">{portfolioImages.length}</span>
          <span className="stat-label">Portfolio Items</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">0</span>
          <span className="stat-label">Orders Accepted</span>
        </div>
      </section>

      <section className="portfolio-section">
        <div className="portfolio-header">
          <h2 className="portfolio-title">Portfolio</h2>
          {isOwnProfile && (
            <button type="button" className="portfolio-upload-btn" onClick={() => uploadInput.current?.click()} disabled={uploading || pendingUpload !== null}>
              {uploading ? "Uploading…" : "+ Upload Design"}
            </button>
          )}
        </div>

        <div className="portfolio-grid">
          {isOwnProfile && pendingUpload && (
            <div className="portfolio-item portfolio-item--pending">
              <img src={pendingUpload.previewUrl} alt="Pending upload" className="portfolio-image" />
              <div className="portfolio-item-overlay">
                <div className="portfolio-item-actions">
                  <button type="button" className="portfolio-action-btn portfolio-action-btn--confirm" onClick={handlePortfolioUpload} disabled={uploading}>
                    Upload
                  </button>
                  <button type="button" className="portfolio-action-btn portfolio-action-btn--cancel" onClick={cancelPendingUpload}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="portfolio-item portfolio-item--upload">
            <label className="portfolio-upload-label" onClick={() => uploadInput.current?.click()}>
              <div className="portfolio-upload-content">
                <span className="portfolio-upload-icon">+</span>
                <span className="portfolio-upload-text">Add New Design</span>
              </div>
              <input ref={uploadInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileSelect} style={{ display: "none" }} disabled={uploading || pendingUpload !== null} />
            </label>
          </div>

          {portfolioImages.map((image, index) => {
            const imageUrl = toImageUrl(image);
            const publicId = getPublicId(image);
            const canDelete = isOwnProfile && isCloudinaryAsset(image);
            return (
              <div key={imageUrl || index} className="portfolio-item" onClick={() => openPreview(imageUrl)}>
                <img src={imageUrl} alt={`Portfolio item ${index + 1}`} className="portfolio-image" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                <div className="portfolio-item-overlay">
                  <div className="portfolio-item-actions">
                    {canDelete && (
                      <button
                        type="button"
                        className="portfolio-action-btn portfolio-action-btn--delete"
                        onClick={(e) => { e.stopPropagation(); openDeleteConfirm(publicId, imageUrl); }}
                        disabled={deleting === imageUrl}
                        aria-label={`Remove portfolio item ${index + 1}`}
                      >
                        &#215;
                      </button>
                    )}
                    <button
                      type="button"
                      className="portfolio-action-btn portfolio-action-btn--preview"
                      onClick={(e) => { e.stopPropagation(); openPreview(imageUrl); }}
                      aria-label={`View portfolio item ${index + 1}`}
                    >
                      &#8593;
                    </button>
                  </div>
                </div>
                <div className="portfolio-item-caption">Portfolio item {index + 1}</div>
              </div>
            );
          })}
        </div>

        {portfolioImages.length === 0 && !pendingUpload && (
          <div className="portfolio-empty">
            <p>No portfolio items yet.</p>
            {isOwnProfile && (
              <button type="button" className="portfolio-empty-btn" onClick={() => uploadInput.current?.click()}>
                Add your first design
              </button>
            )}
          </div>
        )}
      </section>

      {previewOpen && previewImage && (
        <div className="preview-modal-backdrop" onClick={() => setPreviewOpen(false)}>
          <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="preview-modal-close" onClick={() => setPreviewOpen(false)}>
              &#215;
            </button>
            <img src={previewImage} alt="Preview" className="preview-modal-image" />
          </div>
        </div>
      )}

      {deleteConfirmOpen && deleteTarget && (
        <div className="confirm-modal-backdrop" onClick={closeDeleteConfirm}>
          <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="confirm-modal-title">Delete Portfolio Image?</h3>
            <p className="confirm-modal-description">This will permanently remove the image from your portfolio.</p>
            <div className="confirm-modal-actions">
              <button type="button" className="confirm-btn confirm-btn--cancel" onClick={closeDeleteConfirm}>
                Cancel
              </button>
              <button type="button" className="confirm-btn confirm-btn--delete" onClick={handleDeletePortfolioImage} disabled={deleting === deleteTarget.imageUrl}>
                {deleting === deleteTarget.imageUrl ? "Removing…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {requestModalOpen && !isOwnProfile && (
        <DesignerPortfolioModal
          designer={designerForModal}
          onClose={() => setRequestModalOpen(false)}
        />
      )}
    </div>
  );
}
