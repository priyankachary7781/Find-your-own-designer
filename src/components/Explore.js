import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { toImageUrl } from "../utils/imageAsset";
import logo from "../logo.jpeg";
import DesignerPortfolioModal from "../customer/pages/DesignerPortfolioModal";
import "./Explore.css";

const categories = [
  "All", "Bridal", "Casual", "Blouses", "Indo-Western", "Festive", "Evening", "Formal",
];

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "newest", label: "Newest First" },
];

export default function Explore() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDesigner, setSelectedDesigner] = useState(null);
  const [activeImageIndexes, setActiveImageIndexes] = useState({});

  useEffect(() => {
    let active = true;
    const loadDesigners = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (category && category !== "All") params.set("category", category);
        const { tailors } = await api.get(`/tailors?${params.toString()}`);
        if (!active) return;
        setDesigners(tailors.map((profile) => ({
          id: profile.user?._id || profile.user?.id,
          name: profile.businessName || profile.user?.name || "Tailor",
          title: profile.serviceTypes?.join(" · ") || profile.specialization?.join(" · ") || "Custom tailoring",
          rating: profile.rating || 0,
          startingPrice: profile.startingPrice || 0,
          image: toImageUrl(profile.user?.profileImage) || toImageUrl(profile.portfolioImages?.[0]),
          portfolioImages: (profile.portfolioImages || []).map(toImageUrl).filter(Boolean),
          location: profile.location || profile.user?.location || "",
          tags: [...(profile.specialization || []), ...(profile.serviceTypes || [])],
        })));
        const indexes = {};
        tailors.forEach((profile) => {
          const id = profile.user?._id || profile.user?.id;
          indexes[id] = 0;
        });
        setActiveImageIndexes(indexes);
        setError("");
      } catch (err) {
        if (active) setError(err.message || "Unable to load designers");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDesigners();
    return () => { active = false; };
  }, [query, category]);

  const sortedDesigners = [...designers].sort((a, b) => {
    if (sort === "price_low") return a.startingPrice - b.startingPrice;
    if (sort === "price_high") return b.startingPrice - a.startingPrice;
    if (sort === "rating") return b.rating - a.rating;
    if (sort === "newest") return b.id - a.id;
    return 0;
  });

  const filteredDesigners = sortedDesigners.filter((d) =>
    d.name.toLowerCase().includes(query.toLowerCase()) ||
    d.title.toLowerCase().includes(query.toLowerCase()) ||
    d.location.toLowerCase().includes(query.toLowerCase())
  );

  const handleRequestStitch = (designer) => {
    setSelectedDesigner(designer);
  };

  return (
    <div className="explore-page">
      <header className="explore-header">
        <div className="explore-header-inner">
          <button type="button" className="explore-btn-back" onClick={() => navigate("/auth")}>
            Login / Sign Up
          </button>
          <div className="explore-search">
            <div className="explore-search-inner">
              <svg className="explore-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="search"
                placeholder="Search designs, designers"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="explore-brand">
            <img src={logo} alt="" className="explore-brand-logo" />
            <span className="explore-brand-text">AURA</span>
          </div>
        </div>
      </header>

      <div className="explore-container">
        <aside className="explore-filters">
          <div className="explore-filter-group">
            <p className="explore-filter-label">Category</p>
            <div className="explore-category-chips">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`explore-chip ${category === cat ? "explore-chip--active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="explore-filter-group">
            <p className="explore-filter-label">Sort by</p>
            <select
              className="explore-sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </aside>

        <main className="explore-main">
          <div className="explore-header-bar">
            <h1 className="explore-title">Explore Collections</h1>
            <p className="explore-subtitle">{filteredDesigners.length} designs found</p>
          </div>

          {loading && (
            <div className="explore-loading">
              <div className="explore-spinner" />
              <p className="explore-loading-text">Curating collections…</p>
            </div>
          )}

          {!loading && error && (
            <div className="explore-error" role="alert">{error}</div>
          )}

          {!loading && !error && filteredDesigners.length === 0 && (
            <div className="explore-empty">
              <div className="explore-empty-icon">🔍</div>
              <h2 className="explore-empty-title">No designs found</h2>
              <p className="explore-empty-subtitle">Try adjusting your search or category filter.</p>
              <button type="button" className="explore-btn--primary" onClick={() => { setQuery(""); setCategory("All"); }}>
                Clear Filters
              </button>
            </div>
          )}

          {!loading && !error && filteredDesigners.length > 0 && (
            <div className="explore-grid">
              {filteredDesigners.map((designer) => {
                const images = designer.portfolioImages && designer.portfolioImages.length > 0
                  ? designer.portfolioImages
                  : (designer.image ? [designer.image] : []);
                const activeIdx = activeImageIndexes[designer.id] || 0;
                const currentImage = images[activeIdx] || "";

                return (
                  <article key={designer.id} className="explore-card">
                    <button
                      type="button"
                      className="explore-card-trigger"
                      onClick={() => handleRequestStitch(designer)}
                      aria-label={`View ${designer.name}'s portfolio`}
                    >
                      <div className="explore-card-image-wrap">
                        {currentImage && (
                          <img
                            src={currentImage}
                            alt={designer.name}
                            className="explore-card-image"
                            loading="lazy"
                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                          />
                        )}
                        {!currentImage && (
                          <div className="explore-card-placeholder">
                            <span className="explore-card-placeholder-initial">{designer.name.charAt(0)}</span>
                          </div>
                        )}
                        <div className="explore-card-overlay">
                          <span className="explore-card-category">{designer.tags?.[0] || "Custom"}</span>
                        </div>
                      </div>
                      <div className="explore-card-body">
                        <div className="explore-card-designer">
                          {designer.image ? (
                            <img
                              src={designer.image}
                              alt={designer.name}
                              className="explore-card-designer-avatar"
                              onError={(event) => { event.currentTarget.style.display = "none"; }}
                            />
                          ) : (
                            <span className="explore-card-designer-avatar explore-card-designer-avatar--placeholder" aria-hidden="true">
                              {designer.name.charAt(0)}
                            </span>
                          )}
                          <div className="explore-card-designer-info">
                            <h3 className="explore-card-designer-name">{designer.name}</h3>
                            <p className="explore-card-designer-title">{designer.title}</p>
                          </div>
                        </div>
                        <div className="explore-card-location">
                          <span>📍</span> {designer.location}
                        </div>
                        <div className="explore-card-rating-price">
                          <span className="explore-card-rating">★ {designer.rating}</span>
                          <span className="explore-card-price">From ₹{designer.startingPrice || 4500}</span>
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </main>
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