import { useNavigate } from "react-router-dom";
import { useState } from "react";
import logo from "../logo.jpeg"; // Adjust path if needed

function Explore() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const dresses = [
    { name: "Lavender Bloom Dress", designer: "By Aanya Studio", price: "₹1,999", rating: "4.7", image: "https://images.unsplash.com/photo-1617922001439-4a2e6562f328" },
    { name: "Floral Ethnic Kurta", designer: "By Meera Designs", price: "₹2,499", rating: "4.6", image: "https://images.unsplash.com/photo-1583391733956-6c78276477e1" },
    { name: "Beige Co-ord Set", designer: "By Lune Atelier", price: "₹2,199", rating: "4.5", image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf" },
    { name: "Plum Evening Gown", designer: "By Nysa Couture", price: "₹4,199", rating: "4.8", image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8" },
    { name: "Pastel Summer Dress", designer: "By Iris Studio", price: "₹1,799", rating: "4.4", image: "https://images.unsplash.com/photo-1520975916090-3105956dac38" },
    { name: "Soft Floral Saree", designer: "By Riva Ethnic", price: "₹3,299", rating: "4.6", image: "https://images.unsplash.com/photo-1618354691551-44de113f0164" },
    { name: "Lavender Kurta Set", designer: "By Anvi Designs", price: "₹2,599", rating: "4.7", image: "https://images.unsplash.com/photo-1618220179428-22790b461013" },
    { name: "Classic Brown Dress", designer: "By Noor Atelier", price: "₹2,199", rating: "4.3", image: "https://images.unsplash.com/photo-1600180758890-6b94519a8ba6" },
    { name: "Indo-Western Gown", designer: "By Vanya Couture", price: "₹3,899", rating: "4.8", image: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956" },
    { name: "Minimal Beige Dress", designer: "By Elara Studio", price: "₹1,899", rating: "4.5", image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1" },
  ];

  const filteredDresses = dresses.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.designer.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ background: "#EDE9F0", minHeight: "100vh" }}>
      {/* NAVBAR */}
      <div style={navbar}>
        {/* LEFT SIDE: Login/Signup */}
        <button style={authBtn} onClick={() => navigate("/auth")}>
          Login / Sign Up
        </button>

        {/* SEARCH BAR */}
        <div style={searchBox}>
          <span className="material-symbols-outlined" style={searchIcon}>
            search
          </span>
          <input
            placeholder="Search designs, designers"
            style={searchInput}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* RIGHT SIDE: Logo + MYAPP */}
        <div style={logoBox}>
          <img src={logo} alt="logo" style={logoStyle} />
          <span style={logoText}>MYAPP</span>
        </div>
      </div>

      {/* GRID */}
      <div style={grid}>
        {filteredDresses.map((item, i) => (
          <DressCard key={i} {...item} />
        ))}
      </div>
    </div>
  );
}

function DressCard({ name, designer, price, rating, image }) {
  return (
    <div style={card}>
      <div style={imageBox}>
        <img src={image} alt={name} style={imageStyle} />
        <div style={designerTag}>{designer}</div>
      </div>

      <h4 style={cardTitle}>{name}</h4>
      <p style={ratingText}>★ {rating}</p>
      <p style={priceText}>{price}</p>
    </div>
  );
}

/* STYLES */
const navbar = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "16px 28px",
  background: "#FFFFFF",
  boxShadow: "0 2px 10px rgba(0,0,0,0.08)"
};

const searchBox = {
  display: "flex",
  alignItems: "center",
  background: "#E8D9F3",
  padding: "10px 16px",
  borderRadius: "999px",
  width: "45%"
};

const searchIcon = {
  fontSize: "22px",
  color: "#5A2D82",
  marginRight: "10px"
};

const searchInput = {
  border: "none",
  outline: "none",
  background: "transparent",
  width: "100%",
  fontSize: "14px"
};

const logoBox = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  marginLeft: "16px"
};

const logoStyle = {
  height: "48px",
  width: "48px",
  borderRadius: "50%",
  objectFit: "cover"
};

const logoText = {
  fontWeight: 700,
  color: "#5A2D82",
  fontSize: "20px"
};

const authBtn = {
  padding: "10px 22px",
  borderRadius: "999px",
  border: "none",
  background: "#5A2D82",
  color: "#fff",
  cursor: "pointer"
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
  gap: "26px",
  padding: "28px"
};

const card = {
  background: "#fff",
  padding: "16px",
  borderRadius: "18px",
  boxShadow: "0 8px 22px rgba(59,22,95,0.15)"
};

const imageBox = {
  height: "240px",
  borderRadius: "14px",
  overflow: "hidden",
  position: "relative"
};

const imageStyle = {
  width: "100%",
  height: "100%",
  objectFit: "cover"
};

const designerTag = {
  position: "absolute",
  bottom: 0,
  width: "100%",
  background: "rgba(59,22,95,0.85)",
  color: "#fff",
  padding: "8px",
  fontSize: "13px"
};

const cardTitle = { margin: "10px 0 4px", color: "#3B165F" };
const ratingText = { margin: 0, color: "#5A2D82" };
const priceText = { fontWeight: 700, color: "#3B165F" };

export default Explore;
