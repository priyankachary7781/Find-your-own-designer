import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import DesignerPortfolioModal from "./DesignerPortfolioModal";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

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
  const [activeImageIndexes, setActiveImageIndexes] = useState({});
  const [likedPosts, setLikedPosts] = useState({});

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
        const indexes = {};
        tailors.forEach((profile) => {
          const id = profile.user?._id || profile.user?.id;
          indexes[id] = 0;
        });
        setActiveImageIndexes(indexes);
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

  return (
    <div style={{ minHeight: "100vh", background: AURA_BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: AURA_TEXT_DARK, lineHeight: 1.2 }}>
            Find your perfect designer
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "15px", color: AURA_TEXT_MUTED }}>
            Browse curated experts, compare styles, and request custom work in one place.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK, textTransform: "uppercase", letterSpacing: "0.5px" }}>Search designers, styles, collections</label>
            <input
              placeholder="e.g. Bridal, Silk Saree, Bespoke Suit"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{
                width: "100%",
                padding: "12px 14px",
                height: 44,
                borderRadius: 12,
                border: `1px solid ${AURA_BORDER}`,
                background: "#fff",
                fontSize: "14px",
                color: AURA_TEXT_DARK,
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK, textTransform: "uppercase", letterSpacing: "0.5px" }}>Location</label>
            <input
              placeholder="e.g. Mumbai, Delhi"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              style={{
                width: "100%",
                padding: "12px 14px",
                height: 44,
                borderRadius: 12,
                border: `1px solid ${AURA_BORDER}`,
                background: "#fff",
                fontSize: "14px",
                color: AURA_TEXT_DARK,
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK, textTransform: "uppercase", letterSpacing: "0.5px" }}>Service type</label>
            <input
              placeholder="e.g. Stitching, Alterations, Draping"
              value={serviceType}
              onChange={(event) => setServiceType(event.target.value)}
              style={{
                width: "100%",
                padding: "12px 14px",
                height: 44,
                borderRadius: 12,
                border: `1px solid ${AURA_BORDER}`,
                background: "#fff",
                fontSize: "14px",
                color: AURA_TEXT_DARK,
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
            <button type="button" onClick={useMyLocation} style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "10px 16px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", color: AURA_TEXT_DARK,
              fontSize: "13px", fontWeight: "600",
              cursor: "pointer", boxSizing: "border-box",
            }}>
              📍 Use my location
            </button>
            {coordinates && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <label style={{ fontSize: "12px", fontWeight: "600", color: AURA_TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.5px" }}>Within km</label>
                <input
                  type="number" min="1" max="500"
                  value={radiusKm}
                  onChange={(event) => setRadiusKm(Number(event.target.value) || 1)}
                  style={{
                    width: 90, padding: "10px 12px", height: 44,
                    borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
                    background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
                    boxSizing: "border-box", outline: "none",
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <p style={{ color: AURA_TEXT_MUTED }}>Loading tailors…</p>
          </div>
        )}
        {!loading && error && (
          <div style={{ padding: "20px 0", color: "#c0392b", textAlign: "center" }} role="alert">{error}</div>
        )}
        {!loading && !error && designers.length === 0 && (
          <div style={{ padding: "40px 0", textAlign: "center", color: AURA_TEXT_MUTED }}>
            <p style={{ fontSize: "16px", marginBottom: 8 }}>No tailors match those filters.</p>
            <p style={{ fontSize: "14px", opacity: 0.7 }}>Try widening your search or location.</p>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {designers.map((designer, idx) => {
            const images = designer.portfolioImages && designer.portfolioImages.length > 0
              ? designer.portfolioImages
              : (designer.image ? [designer.image] : []);
            const activeIdx = activeImageIndexes[designer.id] || 0;
            const currentImage = images[activeIdx] || "";

            return (
              <article
                key={designer.id}
                style={{
                  background: AURA_CARD,
                  borderRadius: 20,
                  boxShadow: "0 8px 24px rgba(59,22,95,0.08)",
                  overflow: "hidden",
                  border: `1px solid ${AURA_BORDER}`,
                }}
              >
                <div style={{ padding: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <img
                      src={designer.image || "https://i.pravatar.cc/150?u=1"}
                      alt={designer.name}
                      style={{
                        width: 40, height: 40, borderRadius: "50%", objectFit: "cover",
                        border: `2px solid ${AURA_PRIMARY}`,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
                        <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                          {designer.name}
                        </h3>
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: 4,
                          padding: "2px 8px", borderRadius: 6, background: "#f3e8ff",
                          color: AURA_PRIMARY, fontSize: "11px", fontWeight: "700",
                        }}>
                          ✔ Verified
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: "12px", color: AURA_TEXT_MUTED }}>
                        {designer.location} · {designer.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(designer)}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "6px 12px", borderRadius: 999, border: `1px solid ${AURA_PRIMARY}`,
                        background: "transparent", color: AURA_PRIMARY,
                        fontSize: "12px", fontWeight: "700", cursor: "pointer",
                      }}
                    >
                      Request Custom Stitch
                    </button>
                  </div>

                  <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 5", borderRadius: 16, overflow: "hidden", background: "#f5f2fa", marginBottom: 12 }}>
                    {currentImage && (
                      <img
                        src={currentImage}
                        alt={`${designer.name} outfit`}
                        style={{
                          width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                          display: "block",
                        }}
                      />
                    )}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImageIndexes(prev => ({ ...prev, [designer.id]: ((prev[designer.id] || 0) - 1 + images.length) % images.length }));
                          }}
                          style={{
                            position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
                            width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,0.85)",
                            border: "none", color: AURA_TEXT_DARK, fontSize: "20px",
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                          }}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImageIndexes(prev => ({ ...prev, [designer.id]: ((prev[designer.id] || 0) + 1) % images.length }));
                          }}
                          style={{
                            position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                            width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,0.85)",
                            border: "none", color: AURA_TEXT_DARK, fontSize: "20px",
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                          }}
                        >
                          ›
                        </button>
                        <div style={{
                          position: "absolute", bottom: 8, left: "50%", transform: "translateX(-50%)",
                          display: "flex", gap: 4,
                        }}>
                          {images.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveImageIndexes(prev => ({ ...prev, [designer.id]: i }));
                              }}
                              style={{
                                width: 7, height: 7, borderRadius: "50%", border: "none",
                                background: i === activeIdx ? AURA_PRIMARY : "#d4c4e8",
                                cursor: "pointer", padding: 0,
                              }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={(e) => handleLike(e, designer.id)}
                        style={{
                          display: "flex", alignItems: "center", gap: 4,
                          background: "none", border: "none", cursor: "pointer",
                          color: likedPosts[designer.id] ? "#e11d48" : AURA_TEXT_MUTED,
                          fontSize: "16px", padding: 0,
                        }}
                      >
                        {likedPosts[designer.id] ? "♥" : "♡"}
                      </button>
                      {likedPosts[designer.id] && (
                        <span style={{ fontSize: "13px", fontWeight: "600", color: "#e11d48" }}>1</span>
                      )}
                      <button type="button" style={{
                        display: "flex", alignItems: "center", gap: 4,
                        background: "none", border: "none", cursor: "pointer",
                        color: AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                      }}>
                        💬
                      </button>
                      <button type="button" onClick={() => handleShare(designer)} style={{
                        display: "flex", alignItems: "center", gap: 4,
                        background: "none", border: "none", cursor: "pointer",
                        color: AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                      }}>
                        🔗
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(designer)}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "6px 12px", borderRadius: 999, border: `1px solid ${AURA_PRIMARY}`,
                        background: AURA_PRIMARY, color: "#fff",
                        fontSize: "12px", fontWeight: "700", cursor: "pointer",
                      }}
                    >
                      Request Custom Stitch
                    </button>
                  </div>

                  <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: AURA_TEXT_MUTED, lineHeight: 1.4 }}>
                    {designer.bio || "Bespoke tailoring crafted for you."}
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      fontSize: "13px", fontWeight: "700", color: AURA_TEXT_DARK,
                    }}>
                      Custom from ₹{designer.startingPrice || 4500}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(designer)}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "6px 12px", borderRadius: 999, border: `1px solid ${AURA_PRIMARY}`,
                        background: AURA_PRIMARY, color: "#fff",
                        fontSize: "12px", fontWeight: "700", cursor: "pointer",
                      }}
                    >
                      View Studio
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {(designer.tags || []).slice(0, 5).map((tag) => (
                      <span
                        key={tag}
                        style={{
                          display: "inline-block", padding: "4px 10px", borderRadius: 999,
                          background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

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

function handleShare(designer) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
  }
  alert(`Share ${designer.name}'s design with your colleagues.`);
}
