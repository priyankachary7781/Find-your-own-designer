import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./Profile.css"; // Reuse the same CSS for consistent styling

export default function EditProfile({ user, setUser, darkMode, setDarkMode }) {
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [location, setLocation] = useState(user.location);
  const [tags, setTags] = useState(user.capabilities || []);
  const [bio, setBio] = useState(user.bio || "");
  const [startingPrice, setStartingPrice] = useState(user.startingPrice || 0);
  const [latitude, setLatitude] = useState(user.coordinates?.coordinates?.[1] ?? "");
  const [longitude, setLongitude] = useState(user.coordinates?.coordinates?.[0] ?? "");
  const [tagInput, setTagInput] = useState("");
  const [savedMessage, setSavedMessage] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user.name || "");
    setLocation(user.location || "");
    setTags(user.specialization || user.capabilities || []);
    setBio(user.bio || "");
    setStartingPrice(user.startingPrice || 0);
    setLatitude(user.coordinates?.coordinates?.[1] ?? "");
    setLongitude(user.coordinates?.coordinates?.[0] ?? "");
  }, [user]);

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await api.put("/profile", {
        name,
        location,
        businessName: user.businessName || name,
        bio,
        specialization: tags,
        serviceTypes: user.serviceTypes || [],
        startingPrice: Number(startingPrice),
        coordinates: latitude !== "" && longitude !== ""
          ? { type: "Point", coordinates: [Number(longitude), Number(latitude)] }
          : undefined,
      });
      setUser({
        ...user,
        ...result.user,
        ...result.tailorProfile,
        capabilities: result.tailorProfile?.specialization || tags,
      });
      setSavedMessage(true);
    } catch (error) {
      toast.error(error.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user.name);
    setLocation(user.location);
    setTags(user.capabilities || []);
    setBio(user.bio || "");
    setStartingPrice(user.startingPrice || 0);
    setLatitude(user.coordinates?.coordinates?.[1] ?? "");
    setLongitude(user.coordinates?.coordinates?.[0] ?? "");
    setTagInput("");
  };

  const handlePhotoChange = () => {
    alert("Photo change functionality would be implemented here");
  };

  useEffect(() => {
    if (!savedMessage) return;
    const timeout = setTimeout(() => setSavedMessage(false), 2000);
    return () => clearTimeout(timeout);
  }, [savedMessage]);

  return (
    <div className="profile-shell" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <button
          onClick={() => navigate('/profile')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            border: 'none',
            background: 'none',
            color: '#5d2e87',
            fontSize: '16px',
            cursor: 'pointer',
            padding: '0'
          }}
        >
          ← Back
        </button>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontWeight: '600', color: '#5d2e87' }}>Dark Mode</label>
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              width: '50px',
              height: '28px',
              borderRadius: '999px',
              border: 'none',
              background: darkMode ? '#6c3aaf' : '#ccc',
              cursor: 'pointer',
              position: 'relative',
              transition: 'background 0.3s',
              padding: 0
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'white',
                top: '2px',
                left: darkMode ? '24px' : '2px',
                transition: 'left 0.3s'
              }}
            />
          </button>
        </div>
      </div>
      {savedMessage && (
        <div style={{
          marginBottom: '16px',
          padding: '12px 16px',
          borderRadius: '14px',
          background: '#e8f0ff',
          color: '#2a2a72',
          fontWeight: 600
        }}>
          Changes saved successfully!
        </div>
      )}

      <div className="profile-header" style={{ gridTemplateColumns: '30% 70%' }}>
        <div className="profile-picture-card">
          <div className="profile-picture" onClick={handlePhotoChange} style={{ cursor: 'pointer' }}>
            {user.name.charAt(0)}
            <div style={{
              position: 'absolute',
              bottom: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(0,0,0,0.7)',
              color: 'white',
              padding: '4px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              Change Photo
            </div>
          </div>
        </div>

        <div className="profile-details">
          <div>
            <p className="profile-bio">
              Update your profile information and design capabilities.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="config-input"
                placeholder="Enter your name"
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="config-input"
                placeholder="Enter your location"
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>About your work</label>
              <textarea value={bio} onChange={(event) => setBio(event.target.value)} className="config-input" maxLength={2000} />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Starting price</label>
              <input type="number" min="0" value={startingPrice} onChange={(event) => setStartingPrice(event.target.value)} className="config-input" />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Latitude</label>
              <input type="number" min="-90" max="90" step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} className="config-input" />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Longitude</label>
              <input type="number" min="-180" max="180" step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} className="config-input" />
            </div>

            <div className="config-item">
              <label style={{ fontWeight: '700', color: '#5d2e87' }}>Design Capabilities</label>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="config-input"
                placeholder="Type a capability and press Enter to add"
                style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px', maxWidth: '100%', boxSizing: 'border-box' }}>
                {tags.map((tag) => (
                  <div key={tag} className="specialty-tag" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#f9f0ff',
                    color: '#6c3aaf',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '0.9rem',
                    fontWeight: '600'
                  }}>
                    {tag}
                    <span
                      onClick={() => handleRemoveTag(tag)}
                      style={{
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        color: '#6c3aaf',
                        marginLeft: '4px'
                      }}
                    >
                      ×
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button className="edit-profile-btn" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                onClick={handleCancel}
                style={{
                  width: 'fit-content',
                  background: '#f9f0ff',
                  color: '#5d2e87',
                  border: '1px solid rgba(93, 46, 135, 0.2)',
                  padding: '14px 24px',
                  borderRadius: '16px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}