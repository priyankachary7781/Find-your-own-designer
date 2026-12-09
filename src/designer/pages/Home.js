import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";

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
      "https://images.unsplash.com/photo-1495121605193-b116b5b9c5d2?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Luxurious silk saree with modern patterns and a tailor-made silhouette.",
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
      "https://images.unsplash.com/photo-1495121605193-b116b5b9c5d2?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Tailored for elegance and comfort, this piece features delicate beading and a refined finish.",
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
      "https://images.unsplash.com/photo-1495121605193-b116b5b9c5d2?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Modern saree drape with soft textures and effortless movement.",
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
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
    ],
    description: "Custom suit ready for formal occasions and business meetings.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [wishlist, setWishlist] = useState([]);
  const [activeImageIndexes, setActiveImageIndexes] = useState(
    posts.reduce((acc, post) => ({ ...acc, [post.id]: 0 }), {})
  );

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

  const handleShare = (post) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    alert(`Share ${post.tailor}'s design with your colleagues.`);
  };

  const handleMessage = (post) => {
    alert(`Send an inquiry to ${post.tailor}.`);
  };

  return (
    <div className="home-page">
      <div className="home-topbar">
        <div className="home-page-header">
          <div className="home-title">
            <h1>Discover Tailored Stories</h1>
            <p className="home-subtitle">
              Browse trending designer looks, curated inspirations, and premium tailoring
              details.
            </p>
          </div>
          <button
            className="home-notification-bell"
            onClick={() => navigate("/requests")}
            type="button"
            aria-label="Go to requests"
          >
            🔔
          </button>
        </div>
        <div className="categories-strip">
          {categories.map((category) => (
            <button
              key={category}
              className={`category-pill ${selectedCategory === category ? "active" : ""}`}
              onClick={() => setSelectedCategory(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="home-feed">
        {filteredPosts.map((post) => (
          <article key={post.id} className="feed-post">
            <div className="post-header">
              <div className="post-user">
                <img src={post.avatar} alt={post.tailor} className="post-avatar" />
                <div className="tailor-copy">
                  <div className="tailor-meta">
                    <span className="post-tailor">{post.tailor}</span>
                    {post.topRated && <span className="tailor-badge">Top Rated</span>}
                  </div>
                  <span className="post-subtitle">{post.category} designer</span>
                </div>
              </div>
              <span className="verified-pill">✔ Verified</span>
            </div>

            <div className="image-carousel">
              <img
                src={post.images[activeImageIndexes[post.id]]}
                alt={`${post.tailor} design`}
                className="carousel-image"
              />
              <div className="carousel-dots">
                {post.images.map((_, index) => (
                  <button
                    key={index}
                    className={`carousel-dot ${activeImageIndexes[post.id] === index ? "active" : ""}`}
                    onClick={() => setActiveImageIndex(post.id, index)}
                    type="button"
                    aria-label={`View image ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            <div className="post-engagement">
              <button
                className={`icon-button heart-btn ${wishlist.includes(post.id) ? "liked" : ""}`}
                onClick={() => toggleWishlist(post.id)}
                type="button"
              >
                ❤️
                <span>Wishlist</span>
              </button>
              <button className="icon-button message-btn" onClick={() => handleMessage(post)} type="button">
                💬
                <span>Inquire</span>
              </button>
              <button className="icon-button share-btn" onClick={() => handleShare(post)} type="button">
                🔗
                <span>Share</span>
              </button>
            </div>

            <div className="post-footer">
              <p className="post-caption">{post.caption}</p>
              <p className="post-description">{post.description}</p>
              <div className="post-tags">
                {post.tags.map((tag) => (
                  <button key={tag} className="tag-pill" type="button">
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
