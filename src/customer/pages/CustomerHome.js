import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import DesignerPortfolioModal from "./DesignerPortfolioModal";
import "./CustomerHome.css";

export default function CustomerHome() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [radiusKm, setRadiusKm] = useState(25);
  const [coordinates, setCoordinates] = useState(null);
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDesigner, setSelectedDesigner] = useState(null);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (search.trim()) query.set("search", search.trim());
    if (location.trim()) query.set("location", location.trim());
    if (serviceType.trim()) query.set("serviceType", serviceType.trim());
    if (coordinates) {
      query.set("latitude", coordinates.latitude);
      query.set("longitude", coordinates.longitude);
      query.set("radiusKm", radiusKm);
    }
    setLoading(true);
    api.get(`/tailors?${query.toString()}`)
      .then(({ tailors }) => {
        if (!active) return;
        setDesigners(tailors.map((profile) => ({
          id: profile.user?._id || profile.user?.id,
          name: profile.businessName || profile.user?.name || "Tailor",
          title: profile.serviceTypes?.join(" · ") || profile.specialization?.join(" · ") || "Custom tailoring",
          rating: profile.rating || 0,
          startingPrice: profile.startingPrice || 0,
          bio: profile.bio || "",
          image: profile.user?.profileImage || profile.portfolioImages?.[0] || "",
          tags: [...(profile.specialization || []), ...(profile.serviceTypes || [])],
          portfolioImages: profile.portfolioImages || [],
          location: profile.location || profile.user?.location || "",
        })));
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load tailors");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, location, serviceType, coordinates, radiusKm]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location is not available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setCoordinates({ latitude: coords.latitude, longitude: coords.longitude }),
      () => toast.error("Unable to access your location")
    );
  };

  return (
    <div className="customer-home-shell">
      <div className="customer-home-header">
        <div>
          <h1>Find your perfect designer</h1>
          <p>Browse curated experts, compare styles, and request custom work in one place.</p>
        </div>
      </div>

      <div className="customer-search-row">
        <input
          className="customer-search-input"
          placeholder="Search designers, styles, and collections"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <input
          className="customer-search-input"
          placeholder="Location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
        />
        <input
          className="customer-search-input"
          placeholder="Service type"
          value={serviceType}
          onChange={(event) => setServiceType(event.target.value)}
        />
        <button type="button" onClick={useMyLocation}>Use my location</button>
        {coordinates && (
          <label>
            Within km
            <input type="number" min="1" max="500" value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value) || 1)} />
          </label>
        )}
      </div>

      <div className="feed-container customer-cards-grid">
        {loading && <p>Loading tailors...</p>}
        {!loading && error && <p role="alert">{error}</p>}
        {!loading && !error && designers.length === 0 && <p>No tailors match those filters.</p>}
        {designers.map((designer) => (
          <article key={designer.id} className="customer-designer-card">
            <div className="designer-image-wrap">
                {designer.image && <img src={designer.image} alt={designer.name} />}
            </div>
            <div className="designer-card-body">
              <div className="designer-title-row">
                <h3>{designer.name}</h3>
                <span className="designer-rating">⭐ {designer.rating}</span>
              </div>
              <p className="designer-subtitle">{designer.title}</p>
              <p className="designer-price">{designer.location}{designer.startingPrice ? ` · Starting from ₹${designer.startingPrice}` : ""}</p>
              <div className="designer-tags-row">
                {designer.tags.map((tag) => (
                  <span key={tag} className="designer-tag">{tag}</span>
                ))}
              </div>
              <button
                type="button"
                className="designer-action-btn"
                onClick={() => setSelectedDesigner(designer)}
              >
                View Portfolio
              </button>
            </div>
          </article>
        ))}
      </div>
      {selectedDesigner && (
        <DesignerPortfolioModal
          designer={selectedDesigner}
          onClose={() => setSelectedDesigner(null)}
        />
      )}
    </div>
  );
}
