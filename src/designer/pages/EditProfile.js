import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl } from "../../utils/imageAsset";
import "./EditProfile.css";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function EditProfile({ user, setUser }) {
  const navigate = useNavigate();
  const photoInput = useRef(null);
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [location, setLocation] = useState(user.location || "");
  const [studioCity, setStudioCity] = useState(user.location || "");
  const [tags, setTags] = useState(user.specialization || user.capabilities || []);
  const [bio, setBio] = useState(user.bio || "");
  const [yearsExperience, setYearsExperience] = useState(user.yearsExperience || "");
  const [startingPrice, setStartingPrice] = useState(user.startingPrice || "");
  const [latitude, setLatitude] = useState(user.coordinates?.coordinates?.[1] ?? "");
  const [longitude, setLongitude] = useState(user.coordinates?.coordinates?.[0] ?? "");
  const [locationCaptured, setLocationCaptured] = useState(Boolean(user.coordinates));
  const [tagInput, setTagInput] = useState("");
  const [savedMessage, setSavedMessage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const currentProfileImage = toImageUrl(user.profileImage);

  useEffect(() => {
    setName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setLocation(user.location || "");
    setStudioCity(user.location || "");
    setTags(user.specialization || user.capabilities || []);
    setBio(user.bio || "");
    setYearsExperience(user.yearsExperience || "");
    setStartingPrice(user.startingPrice || "");
    setLatitude(user.coordinates?.coordinates?.[1] ?? "");
    setLongitude(user.coordinates?.coordinates?.[0] ?? "");
    setLocationCaptured(Boolean(user.coordinates));
    setPhotoFile(null);
    setPhotoPreview(null);
    setErrors({});
  }, [user]);

  const handleAddTag = (e) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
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
    setErrors((prev) => ({ ...prev, photo: "" }));
  };

  const removePhotoPreview = () => {
    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = "Name is required";
    if (!location.trim()) nextErrors.location = "Location is required";
    if (!bio.trim()) nextErrors.bio = "Bio is required";
    if (!startingPrice.trim()) nextErrors.startingPrice = "Starting price is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      // Only upload + send a new profile image when the user picked one.
      // Sending the loaded image back unchanged risks the backend treating
      // the URL-string echo as a replacement and deleting the stored asset.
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
        name,
        location,
        email,
        phone,
        businessName: user.businessName || name,
        bio,
        specialization: tags,
        serviceTypes: user.serviceTypes || [],
        startingPrice: Number(startingPrice),
        yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
        ...(uploadedProfileImage ? { profileImage: uploadedProfileImage } : {}),
        coordinates: latitude !== "" && longitude !== ""
          ? { type: "Point", coordinates: [Number(longitude), Number(latitude)] }
          : undefined,
      });
      setUser({
        ...user,
        ...result.user,
        ...result.tailorProfile,
        capabilities: result.tailorProfile?.specialization || tags,
        profileImage: result.user.profileImage,
      });
      setSavedMessage(true);
      setErrors({});
    } catch (error) {
      toast.error(error.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setLocation(user.location || "");
    setStudioCity(user.location || "");
    setTags(user.specialization || user.capabilities || []);
    setBio(user.bio || "");
    setYearsExperience(user.yearsExperience || "");
    setStartingPrice(user.startingPrice || "");
    setLatitude(user.coordinates?.coordinates?.[1] ?? "");
    setLongitude(user.coordinates?.coordinates?.[0] ?? "");
    setLocationCaptured(Boolean(user.coordinates));
    setTagInput("");
    removePhotoPreview();
    setErrors({});
  };

  const useCurrentStudioLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLatitude(String(coords.latitude));
        setLongitude(String(coords.longitude));
        setLocationCaptured(true);
        toast.success("Studio location captured");
      },
      () => toast.error("Unable to access your location")
    );
  };

  useEffect(() => {
    if (!savedMessage) return;
    const timeout = setTimeout(() => setSavedMessage(false), 2000);
    return () => clearTimeout(timeout);
  }, [savedMessage]);

  return (
    <div className="edit-profile-page">
      <div className="edit-profile-container">
        <button type="button" className="edit-profile-back" onClick={() => navigate("/profile")}>
          ← Back to Profile
        </button>

        {savedMessage && (
          <div className="edit-profile-alert edit-profile-alert--success">
            Changes saved successfully!
          </div>
        )}

        <div className="edit-profile-form">
          <div className="edit-profile-section">
            <h2 className="edit-profile-section-title">Profile Photo</h2>
            <div className="edit-profile-photo-wrapper">
              <div className="edit-profile-photo">
                {photoPreview ? (
                  <img src={photoPreview} alt={user.name || "Profile"} className="edit-profile-photo-img" />
                ) : currentProfileImage ? (
                  <img src={currentProfileImage} alt={user.name || "Profile"} className="edit-profile-photo-img" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                ) : (
                  <div className="edit-profile-photo-placeholder">{user.name ? user.name.charAt(0) : "?"}</div>
                )}
              </div>
              {photoFile && (
                <button type="button" className="edit-profile-photo-remove" onClick={removePhotoPreview}>
                  ×
                </button>
              )}
              <button type="button" className="edit-profile-photo-change" onClick={() => photoInput.current?.click()}>
                Change Photo
              </button>
              <input
                ref={(el) => { photoInput.current = el; }}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="edit-profile-photo-input"
                disabled={photoFile !== null}
              />
              {errors.photo && (
                <span className="edit-profile-error">{errors.photo}</span>
              )}
            </div>
          </div>

          <div className="edit-profile-section">
            <h2 className="edit-profile-section-title">Personal Information</h2>
            <div className="edit-profile-fields">
              <div className="edit-profile-field">
                <label className="edit-profile-label">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`edit-profile-input ${errors.name ? "edit-profile-input--error" : ""}`}
                  placeholder="Enter your full name"
                />
                {errors.name && <span className="edit-profile-error">{errors.name}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`edit-profile-input ${errors.email ? "edit-profile-input--error" : ""}`}
                  placeholder="Enter your email"
                />
                {errors.email && <span className="edit-profile-error">{errors.email}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`edit-profile-input ${errors.phone ? "edit-profile-input--error" : ""}`}
                  placeholder="Enter your phone number"
                />
                {errors.phone && <span className="edit-profile-error">{errors.phone}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={`edit-profile-input ${errors.location ? "edit-profile-input--error" : ""}`}
                  placeholder="Enter your location"
                />
                {errors.location && <span className="edit-profile-error">{errors.location}</span>}
              </div>
            </div>
          </div>

          <div className="edit-profile-section">
            <h2 className="edit-profile-section-title">Professional Information</h2>
            <div className="edit-profile-fields">
              <div className="edit-profile-field">
                <label className="edit-profile-label">Specialization</label>
                <div className="edit-profile-tags">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    className="edit-profile-input"
                    placeholder="Type a specialization and press Enter"
                  />
                  {tags.map((tag) => (
                    <span key={tag} className="edit-profile-tag">
                      {tag}
                      <button type="button" className="edit-profile-tag-remove" onClick={() => handleRemoveTag(tag)}>
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Years of Experience</label>
                <input
                  type="number"
                  min="0"
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className={`edit-profile-input ${errors.yearsExperience ? "edit-profile-input--error" : ""}`}
                  placeholder="Years of experience"
                />
                {errors.yearsExperience && <span className="edit-profile-error">{errors.yearsExperience}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Professional Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className={`edit-profile-textarea ${errors.bio ? "edit-profile-textarea--error" : ""}`}
                  placeholder="Describe your design experience and services"
                  rows="5"
                />
                {errors.bio && <span className="edit-profile-error">{errors.bio}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Starting Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={startingPrice}
                  onChange={(e) => setStartingPrice(e.target.value)}
                  className={`edit-profile-input ${errors.startingPrice ? "edit-profile-input--error" : ""}`}
                  placeholder="Starting price"
                />
                {errors.startingPrice && <span className="edit-profile-error">{errors.startingPrice}</span>}
              </div>
              <div className="edit-profile-field">
                <label className="edit-profile-label">Studio City / Area</label>
                <input
                  type="text"
                  value={studioCity}
                  onChange={(e) => setStudioCity(e.target.value)}
                  className="edit-profile-input"
                  placeholder="e.g., Banjara Hills, Hyderabad"
                />
                {locationCaptured && (
                  <span className="edit-profile-location-captured">
                    ✓ Studio location captured
                  </span>
                )}
                <button type="button" className="edit-profile-location-btn" onClick={useCurrentStudioLocation}>
                  Use Current Studio Location
                </button>
              </div>
            </div>
          </div>

          <div className="edit-profile-actions">
            <button type="button" className="edit-profile-btn edit-profile-btn--cancel" onClick={handleCancel}>
              Cancel
            </button>
            <button type="button" className="edit-profile-btn edit-profile-btn--save" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
