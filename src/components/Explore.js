import { useNavigate } from "react-router-dom";
import { useState } from "react";
import logo from "../logo.jpeg"; // Adjust path if needed

const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

function Explore() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const dresses = [
    { name: "Lavender Bloom Dress", designer: "By Aanya Studio", price: "₹1,999", rating: "4.7", image: "https://images.unsplash.com/photo-1617922001439-4a2e6562f328", category: "Dress", location: "Mumbai" },
    { name: "Floral Ethnic Kurta", designer: "By Meera Designs", price: "₹2,499", rating: "4.6", image: "https://images.unsplash.com/photo-1583391733956-6c78276477e1", category: "Kurta", location: "Delhi" },
    { name: "Beige Co-ord Set", designer: "By Lune Atelier", price: "₹2,199", rating: "4.5", image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf", category: "Co-ord", location: "Bangalore" },
    { name: "Plum Evening Gown", designer: "By Nysa Couture", price: "₹4,199", rating: "4.8", image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8", category: "Gown", location: "Mumbai" },
    { name: "Pastel Summer Dress", designer: "By Iris Studio", price: "₹1,799", rating: "4.4", image: "https://images.unsplash.com/photo-1520975916090-3105956dac38", category: "Dress", location: "Pune" },
    { name: "Soft Floral Saree", designer: "By Riva Ethnic", price: "₹3,299", rating: "4.6", image: "https://images.unsplash.com/photo-1618354691551-44de113f0164", category: "Saree", location: "Kolkata" },
    { name: "Lavender Kurta Set", designer: "By Anvi Designs", price: "₹2,599", rating: "4.7", image: "https://images.unsplash.com/photo-1618220179428-22790b461013", category: "Kurta", location: "Delhi" },
    { name: "Classic Brown Dress", designer: "By Noor Atelier", price: "₹2,199", rating: "4.3", image: "https://images.unsplash.com/photo-1600180758890-6b94519a8ba6", category: "Dress", location: "Chennai" },
    { name: "Indo-Western Gown", designer: "By Vanya Couture", price: "₹3,899", rating: "4.8", image: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956", category: "Gown", location: "Mumbai" },
    { name: "Minimal Beige Dress", designer: "By Elara Studio", price: "₹1,899", rating: "4.5", image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1", category: "Dress", location: "Hyderabad" },
  ];

  const filteredDresses = dresses.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.designer.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ background: AURA_BG, minHeight: "100vh", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* NAVBAR */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "16px 28px",
        background: "#FFFFFF",
        boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <button style={{
          padding: "10px 22px",
          borderRadius: 999,
          border: "none",
          background: AURA_PRIMARY,
          color: "#fff",
          cursor: "pointer",
          fontSize: "14px",
          fontWeight: "600",
        }} onClick={() => navigate("/auth")}>
          Login / Sign Up
        </button>

        <div style={{
          display: "flex",
          alignItems: "center",
          background: "#E8D9F3",
          padding: "10px 16px",
          borderRadius: "999px",
          width: "45%",
          gap: 10,
        }}>
          <span className="material-symbols-outlined" style={{
            fontSize: "22px",
            color: "#5A2D82",
          }}>
            search
          </span>
          <input
            placeholder="Search designs, designers"
            style={{
              border: "none",
              outline: "none",
              background: "transparent",
              width: "100%",
              fontSize: "14px",
              color: AURA_TEXT_DARK,
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "16px" }}>
          <img src={logo} alt="logo" style={{
            height: "48px",
            width: "48px",
            borderRadius: "50%",
            objectFit: "cover",
          }} />
          <span style={{ fontWeight: 700, color: "#5A2D82", fontSize: "20px" }}>MYAPP</span>
        </div>
      </div>

      {/* FEED */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px", width: "100%" }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
          {filteredDresses.map((item, i) => (
            <article key={i} style={{
              background: AURA_CARD,
              borderRadius: 20,
              boxShadow: "0 8px 24px rgba(59,22,95,0.08)",
              overflow: "hidden",
              border: `1px solid ${AURA_BORDER}`,
            }}>
              <div style={{ padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: "50%", background: "#f3e8ff",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: AURA_PRIMARY, fontSize: "16px", fontWeight: "700",
                  }}>
                    {item.designer.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                      {item.designer}
                    </h4>
                    <p style={{ margin: 0, fontSize: "12px", color: AURA_TEXT_MUTED }}>
                      {item.location} · {item.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    style={{
                      display: "flex", alignItems: "center", gap: 6,
                      padding: "6px 12px", borderRadius: 999, border: `1px solid ${AURA_PRIMARY}`,
                      background: "transparent", color: AURA_PRIMARY,
                      fontSize: "12px", fontWeight: "700", cursor: "pointer",
                    }}
                  >
                    View Studio
                  </button>
                </div>

                <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 5", borderRadius: 16, overflow: "hidden", background: "#f5f2fa", marginBottom: 12 }}>
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{
                      width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                      display: "block",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{
                      display: "flex", alignItems: "center", gap: 2,
                      color: AURA_TEXT_MUTED, fontSize: "14px",
                    }}>
                      ★ {item.rating}
                    </span>
                    <button type="button" style={{
                      background: "none", border: "none", cursor: "pointer",
                      color: AURA_TEXT_MUTED, fontSize: "16px", padding: 0,
                    }}>
                      🔗
                    </button>
                  </div>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    fontSize: "13px", fontWeight: "700", color: AURA_TEXT_DARK,
                  }}>
                    {item.price}
                  </span>
                </div>

                <h4 style={{ margin: "0 0 10px 0", fontSize: "15px", fontWeight: "700", color: AURA_TEXT_DARK }}>
                  {item.name}
                </h4>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span style={{
                    display: "inline-block", padding: "4px 10px", borderRadius: 999,
                    background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                  }}>
                    #{item.category}
                  </span>
                  <span style={{
                    display: "inline-block", padding: "4px 10px", borderRadius: 999,
                    background: "#f3e8ff", color: AURA_PRIMARY, fontSize: "11px", fontWeight: "600",
                  }}>
                    Ready to stitch
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Explore;
