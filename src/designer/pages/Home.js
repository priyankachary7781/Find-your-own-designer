import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DesignerPortfolioModal from "../../customer/pages/DesignerPortfolioModal";

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const categories = ["All", "Bridal", "Casual", "Blouses", "Indo-Western", "Festive"];

const posts = [
  {
    id: 1,
    tailor: "Tanvi Mehra",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80",
    category: "Bridal",
    topRated: true,
    caption: "Handcrafted silk lehenga with Zardosi borders.",
    tags: ["BridalWear", "CustomTailoring"],
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Elegant heavy bridal gown with intricate embroidery. Perfect for your special day.",
    price: "₹4,500",
    location: "Delhi, India",
  },
  {
    id: 2,
    tailor: "Priya Sharma",
    avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?auto=format&fit=crop&w=100&q=80",
    category: "Indo-Western",
    topRated: false,
    caption: "Silk fusion set with clean lines and bold detailing.",
    tags: ["IndoWestern", "DesignerWear"],
    images: [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1495121605193-b116b5b9c5d2?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Luxurious silk saree with modern patterns and a tailor-made silhouette.",
    price: "₹3,200",
    location: "Mumbai, India",
  },
  {
    id: 3,
    tailor: "Rahul Singh",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80",
    category: "Evening",
    topRated: true,
    caption: "Stunning evening gown with delicate beadwork and a flattering silhouette.",
    tags: ["EveningWear", "LuxuryTailoring"],
    images: [
      "https://images.unsplash.com/photo-1520975921260-f12dd7e8a15e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Tailored for elegance and comfort, this piece features delicate beading and a refined finish.",
    price: "₹5,800",
    location: "Bangalore, India",
  },
  {
    id: 4,
    tailor: "Neha Kapoor",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&q=80",
    category: "Casual",
    topRated: false,
    caption: "Modern drape with contemporary textile embellishment.",
    tags: ["CasualWear", "EverydayStyle"],
    images: [
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Modern saree drape with soft textures and effortless movement.",
    price: "₹2,900",
    location: "Pune, India",
  },
  {
    id: 5,
    tailor: "Amit Verma",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&q=80",
    category: "Formal",
    topRated: false,
    caption: "Custom suit with sharp lines and premium fabric.",
    tags: ["FormalWear", "Bespoke"],
    images: [
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1499495378690-1832ff843a53?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Custom suit ready for formal occasions and business meetings.",
    price: "₹6,200",
    location: "Chandigarh, India",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [wishlist, setWishlist] = useState([]);
  const [activeImageIndexes, setActiveImageIndexes] = useState(
    posts.reduce((acc, post) => ({ ...acc, [post.id]: 0 }), {})
  );
  const [likedPosts, setLikedPosts] = useState({});
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedDesigner, setSelectedDesigner] = useState(null);

  const filteredPosts =
    selectedCategory === "All"
      ? posts
      : posts.filter((post) => post.category === selectedCategory);

  const toggleWishlist = (postId) => {
    setWishlist((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId]
    );
  };

  const setActiveImageIndex = (postId, index) => {
    setActiveImageIndexes((prev) => ({ ...prev, [postId]: index }));
  };

  const handleLike = (e, id) => {
    e.stopPropagation();
    setLikedPosts((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      return next;
    });
  };

  const handleShare = (post) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    alert(`Share ${post.tailor}'s design with your colleagues.`);
  };

  const handleMessage = (post) => {
    alert(`Send an inquiry to ${post.tailor}.`);
  };

  const handleRequestStitch = (post) => {
    setSelectedDesigner({
      id: String(post.id),
      name: post.tailor,
      image: post.avatar,
      title: post.category + " designer",
      bio: post.caption,
      tags: post.tags,
      portfolioImages: post.images,
      location: post.location,
      rating: 0,
    });
    setRequestModalOpen(true);
  };

  return (
    <div style={{ minHeight: "100vh", background: AURA_BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "24px 16px" }}>
        <button
            className="home-notification-bell"
            onClick={() => navigate("/requests")}
            type="button"
            aria-label="Go to requests"
            style={{
              width: 44, height: 44, borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", color: AURA_TEXT_DARK, fontSize: "20px",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            🔔
          </button>

        <div style={{ marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: AURA_TEXT_DARK, lineHeight: 1.2 }}>
            Discover Tailored Stories
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "15px", color: AURA_TEXT_MUTED }}>
            Browse trending designer looks, curated inspirations, and premium tailoring details.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 24, overflowX: "auto", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              type="button"
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 16px", borderRadius: 999,
                border: `1px solid ${selectedCategory === category ? AURA_PRIMARY : AURA_BORDER}`,
                background: selectedCategory === category ? AURA_PRIMARY : "#fff",
                color: selectedCategory === category ? "#fff" : AURA_TEXT_DARK,
                fontSize: "13px", fontWeight: "600", cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {category}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {filteredPosts.map((post) => {
            const images = post.images;
            const activeIdx = activeImageIndexes[post.id] || 0;
            const currentImage = images[activeIdx] || "";
            const isLiked = wishlist.includes(post.id);

            return (
              <article
                key={post.id}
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
                      src={post.avatar}
                      alt={post.tailor}
                      style={{
                        width: 40, height: 40, borderRadius: "50%", objectFit: "cover",
                        border: `2px solid ${AURA_PRIMARY}`,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
                        <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                          {post.tailor}
                        </h3>
                        {post.topRated && (
                          <span style={{
                            display: "inline-flex", alignItems: "center", gap: 4,
                            padding: "2px 8px", borderRadius: 6, background: "#f3e8ff",
                            color: AURA_PRIMARY, fontSize: "11px", fontWeight: "700",
                          }}>
                            ✔ Verified
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: "12px", color: AURA_TEXT_MUTED }}>
                        {post.location} · {post.category} designer
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(post)}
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
                        alt={`${post.tailor} design`}
                        style={{
                          width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                          display: "block",
                          transition: "transform 0.3s ease",
                        }}
                      />
                    )}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImageIndex(post.id, (activeIdx - 1 + images.length) % images.length);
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
                            setActiveImageIndex(post.id, (activeIdx + 1) % images.length);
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
                                setActiveImageIndex(post.id, i);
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
                        onClick={(e) => handleLike(e, post.id)}
                        style={{
                          display: "flex", alignItems: "center", gap: 4,
                          background: "none", border: "none", cursor: "pointer",
                          color: likedPosts[post.id] ? "#e11d48" : AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                        }}
                      >
                        {likedPosts[post.id] ? "♥" : "♡"}
                      </button>
                      {likedPosts[post.id] && (
                        <span style={{ fontSize: "13px", fontWeight: "600", color: "#e11d48" }}>1</span>
                      )}
                      <button type="button" onClick={() => handleMessage(post)} style={{
                        display: "flex", alignItems: "center", gap: 4,
                        background: "none", border: "none", cursor: "pointer",
                        color: AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                      }}>
                        💬
                      </button>
                      <button type="button" onClick={() => handleShare(post)} style={{
                        display: "flex", alignItems: "center", gap: 4,
                        background: "none", border: "none", cursor: "pointer",
                        color: AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                      }}>
                        🔗
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(post)}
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
                    {post.caption}
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      fontSize: "13px", fontWeight: "700", color: AURA_TEXT_DARK,
                    }}>
                      Custom from {post.price}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRequestStitch(post)}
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
                    {post.tags.map((tag) => (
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
      </div>

      {requestModalOpen && selectedDesigner && (
        <DesignerPortfolioModal
          designer={selectedDesigner}
          onClose={() => setRequestModalOpen(false)}
        />
      )}
    </div>
  );
}
