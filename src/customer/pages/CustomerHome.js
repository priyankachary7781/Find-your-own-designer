import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import { toImageUrl } from "../../utils/imageAsset";
import DesignerPortfolioModal from "./DesignerPortfolioModal";
import homeIcon from "../../assets/home.png";
import logo from "../../logo.jpeg";
import "./CustomerHome.css";

export default function CustomerHome() {
  const [search, setSearch] = useState("");
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDesigner, setSelectedDesigner] = useState(null);
  const [activeImageIndexes, setActiveImageIndexes] = useState({});
  const [likedPosts, setLikedPosts] = useState({});
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const query = new URLSearchParams();
        if (search.trim()) query.set("search", search.trim());
        setLoading(true);
        const [{ tailors }] = await Promise.all([
          api.get(`/tailors?${query.toString()}`),
        ]);
        if (!active) return;
        setDesigners(tailors.map((profile) => ({
          id: profile.user?._id || profile.user?.id,
          name: profile.businessName || profile.user?.name || "Tailor",
          title: profile.serviceTypes?.join(" · ") || profile.specialization?.join(" · ") || "Custom tailoring",
          rating: profile.rating || 0,
          startingPrice: profile.startingPrice || 0,
          bio: profile.bio || "",
          image: toImageUrl(profile.user?.profileImage) || toImageUrl(profile.portfolioImages?.[0]),
          tags: [...(profile.specialization || []), ...(profile.serviceTypes || [])],
          portfolioImages: (profile.portfolioImages || []).map(toImageUrl).filter(Boolean),
          location: profile.location || profile.user?.location || "",
        })));
        const indexes = {};
        tailors.forEach((profile) => {
          const id = profile.user?._id || profile.user?.id;
          indexes[id] = 0;
        });
        setActiveImageIndexes(indexes);
        setFeatured(tailors.slice(0, 3).map((profile) => ({
          id: profile.user?._id || profile.user?.id,
          name: profile.businessName || profile.user?.name || "Tailor",
          title: profile.serviceTypes?.join(" · ") || profile.specialization?.join(" · ") || "Custom tailoring",
          rating: profile.rating || 0,
          startingPrice: profile.startingPrice || 0,
          bio: profile.bio || "",
          image: toImageUrl(profile.user?.profileImage) || toImageUrl(profile.portfolioImages?.[0]),
          portfolioImages: (profile.portfolioImages || []).map(toImageUrl).filter(Boolean),
          location: profile.location || profile.user?.location || "",
        })));
        setError("");
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load designers");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [search]);

  const handleLike = (e, id) => {
    e.stopPropagation();
    setLikedPosts(prev => {
      const next = { ...prev, [id]: !prev[id] };
      toast.success(next[id] ? "Saved to your lookbook" : "Removed from lookbook");
      return next;
    });
  };

  const handleRequestStitch = (designer) => {
    setSelectedDesigner(designer);
  };

  const categories = [
    { name: "Bridal", count: 24 },
    { name: "Casual", count: 31 },
    { name: "Indo-Western", count: 18 },
    { name: "Festive", count: 22 },
    { name: "Evening", count: 15 },
    { name: "Formal", count: 12 },
  ];

  const handleShare = (designer) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    toast.success(`Copied ${designer.name}'s studio link`);
  };

  return (
    <div className="customer-home">
      <header className="customer-home-hero">
        <div className="customer-home-hero-content">
          <div className="customer-home-hero-eyebrow">Discover Bespoke Tailoring</div>
          <h1 className="customer-home-hero-title">Find Your Own Designer</h1>
          <p className="customer-home-hero-subtitle">
            Luxury editorial tailoring for the modern wardrobe. Handcrafted pieces from verified designers across India.
          </p>
          <div className="customer-home-hero-actions">
            <button
              type="button"
              className="customer-home-btn customer-home-btn--primary"
              onClick={() => setSearch("")}
            >
              Browse All Designers
            </button>
            <button
              type="button"
              className="customer-home-btn customer-home-btn--outline"
              onClick={() => setSearch("Bridal")}
            >
              Bridal Collections
            </button>
          </div>
        </div>
        <div className="customer-home-hero-visual">
          <img src={logo} alt="AURA" className="customer-home-hero-logo" />
        </div>
      </header>

      <div className="customer-home-container">
        <section className="customer-home-search-section">
          <div className="customer-home-search-wrapper">
            <label className="customer-home-search-label">Search designers, styles, collections</label>
            <div className="customer-home-search-field">
              <input
                type="search"
                placeholder="e.g. Bridal, Silk Saree, Bespoke Suit"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </section>

        {loading && (
          <div className="customer-home-loading">
            <div className="customer-home-spinner" />
            <p className="customer-home-loading-text">Curating designer collections…</p>
          </div>
        )}

        {!loading && error && (
          <div className="customer-home-error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && designers.length === 0 && (
          <div className="customer-home-empty">
            <div className="customer-home-empty-icon">🔍</div>
            <h3 className="customer-home-empty-title">No designers match your search</h3>
            <p className="customer-home-empty-subtitle">Try widening your search or browse featured designers below.</p>
            <button type="button" className="customer-home-btn customer-home-btn--primary" onClick={() => setSearch("")}>
              Clear Search
            </button>
          </div>
        )}

        {!loading && !error && designers.length > 0 && (
          <>
            <section className="customer-home-featured">
              <div className="customer-home-section-header">
                <h2 className="customer-home-section-title">Featured Designers</h2>
                <button type="button" className="customer-home-section-link">View all</button>
              </div>
              <div className="customer-home-featured-grid">
                {featured.map((designer) => (
                  <article key={designer.id} className="customer-home-designer-card">
                    <div className="customer-home-designer-image-wrap">
                      {designer.image ? (
                        <img
                          src={designer.image}
                          alt={designer.name}
                          className="customer-home-designer-image"
                          loading="lazy"
                          onError={(event) => { event.currentTarget.style.display = "none"; }}
                        />
                      ) : (
                        <div className="customer-home-image-placeholder" aria-hidden="true">
                          <span>{designer.name.charAt(0)}</span>
                        </div>
                      )}
                      <span className="customer-home-designer-badge">Verified</span>
                    </div>
                    <div className="customer-home-designer-body">
                      <h3 className="customer-home-designer-name">{designer.name}</h3>
                      <p className="customer-home-designer-title">{designer.title}</p>
                      <p className="customer-home-designer-location">{designer.location}</p>
                      <button
                        type="button"
                        className="customer-home-btn customer-home-btn--outline customer-home-btn--full"
                        onClick={() => handleRequestStitch(designer)}
                      >
                        Request Custom Stitch
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="customer-home-categories">
              <div className="customer-home-section-header">
                <h2 className="customer-home-section-title">Fashion Categories</h2>
              </div>
              <div className="customer-home-categories-grid">
                {categories.map((category) => (
                  <button
                    key={category.name}
                    type="button"
                    className={`customer-home-category-pill ${search.toLowerCase().includes(category.name.toLowerCase()) ? "customer-home-category-pill--active" : ""}`}
                    onClick={() => setSearch(category.name)}
                  >
                    {category.name}
                    <span className="customer-home-category-count">{category.count}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="customer-home-trending">
              <div className="customer-home-section-header">
                <h2 className="customer-home-section-title">Trending This Week</h2>
              </div>
              <div className="customer-home-designer-grid">
                {designers.map((designer, idx) => {
                  const images = designer.portfolioImages && designer.portfolioImages.length > 0
                    ? designer.portfolioImages
                    : (designer.image ? [designer.image] : []);
                  const activeIdx = activeImageIndexes[designer.id] || 0;
                  const currentImage = images[activeIdx] || "";
                  const isLiked = likedPosts[designer.id];

                  return (
                    <article key={designer.id} className="customer-home-trending-card">
                      <div className="customer-home-trending-header">
                        <div className="customer-home-designer-meta">
                          {designer.image ? (
                            <img
                              src={designer.image}
                              alt={designer.name}
                              className="customer-home-designer-avatar"
                              onError={(event) => { event.currentTarget.style.display = "none"; }}
                            />
                          ) : (
                            <span className="customer-home-designer-avatar customer-home-designer-avatar--placeholder" aria-hidden="true">
                              {designer.name.charAt(0)}
                            </span>
                          )}
                          <div className="customer-home-designer-info">
                            <h4 className="customer-home-designer-name-sm">{designer.name}</h4>
                            <span className="customer-home-designer-verified">✔ Verified</span>
                          </div>
                          <button
                            type="button"
                            className="customer-home-trending-request"
                            onClick={() => handleRequestStitch(designer)}
                          >
                            Request Stitch
                          </button>
                        </div>
                        <div className="customer-home-trending-actions">
                          <button
                            type="button"
                            className={`customer-home-like-btn ${isLiked ? "customer-home-like-btn--active" : ""}`}
                            onClick={(e) => handleLike(e, designer.id)}
                            aria-label={isLiked ? "Remove from lookbook" : "Add to lookbook"}
                          >
                            {isLiked ? "♥" : "♡"}
                          </button>
                          <button
                            type="button"
                            className="customer-home-share-btn"
                            onClick={() => handleShare(designer)}
                            aria-label="Share"
                          >
                            🔗
                          </button>
                        </div>
                      </div>
                      <div className="customer-home-trending-image-wrap">
                        {currentImage ? (
                          <img
                            src={currentImage}
                            alt={`${designer.name} outfit`}
                            className="customer-home-trending-image"
                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                          />
                        ) : (
                          <div className="customer-home-image-placeholder customer-home-image-placeholder--trending" aria-hidden="true">
                            <span>{designer.name.charAt(0)}</span>
                          </div>
                        )}
                        {images.length > 1 && (
                          <div className="customer-home-trending-dots">
                            {images.map((_, i) => (
                              <button
                                key={i}
                                type="button"
                                className={`customer-home-trending-dot ${i === activeIdx ? "customer-home-trending-dot--active" : ""}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveImageIndexes(prev => ({ ...prev, [designer.id]: i }));
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="customer-home-trending-body">
                        <p className="customer-home-trending-bio">
                          {designer.bio || "Bespoke tailoring crafted for you."}
                        </p>
                        <div className="customer-home-trending-footer">
                          <span className="customer-home-trending-price">
                            Custom from ₹{designer.startingPrice || 4500}
                          </span>
                          <button
                            type="button"
                            className="customer-home-btn customer-home-btn--outline customer-home-btn--sm"
                            onClick={() => handleRequestStitch(designer)}
                          >
                            View Studio
                          </button>
                        </div>
                        <div className="customer-home-trending-tags">
                          {(designer.tags || []).slice(0, 5).map((tag) => (
                            <span key={tag} className="customer-home-tag">#{tag}</span>
                          ))}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {selectedDesigner && (
          <DesignerPortfolioModal
            designer={selectedDesigner}
            onClose={() => setSelectedDesigner(null)}
          />
        )}
      </div>
    </div>
  );
}