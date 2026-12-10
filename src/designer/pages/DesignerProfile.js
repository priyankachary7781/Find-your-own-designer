const AURA_PRIMARY = "#5A2D82";
const AURA_BG = "#EDE9F0";
const AURA_CARD = "#fff";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

const designs = [
  { id: 1, name: "Lavender Gown", price: "₹4,999", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80" },
  { id: 2, name: "Silk Saree", price: "₹7,499", image: "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80" },
  { id: 3, name: "Anarkali Dress", price: "₹5,999", image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80" },
];

export default function DesignerProfile() {
  return (
    <div style={{
      minHeight: "100vh", background: AURA_BG,
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      padding: "40px 16px",
    }}>
      <div style={{ maxWidth: 540, margin: "0 auto" }}>
        <div style={header}>
          <img
            src="https://i.pravatar.cc/120?img=32"
            alt="designer"
            style={{
              width: 60, height: 60, borderRadius: "50%", objectFit: "cover",
              border: `3px solid ${AURA_PRIMARY}`,
            }}
          />
          <h2 style={{ margin: "12px 0 4px", fontSize: "26px", fontWeight: "800", color: AURA_TEXT_DARK }}>Riya Designs</h2>
          <p style={{ margin: 0, fontSize: "15px", color: AURA_TEXT_MUTED }}>Luxury ethnic & modern wear</p>
        </div>

        <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {designs.map((d) => (
            <div key={d.id} style={{
              borderRadius: 16, overflow: "hidden", background: "#fff",
              border: `1px solid ${AURA_BORDER}`, boxShadow: "0 4px 12px rgba(59,22,95,0.06)",
            }}>
              <div style={{ position: "relative", aspectRatio: "4 / 5", background: "#f5f2fa" }}>
                <img
                  src={d.image}
                  alt={d.name}
                  style={{
                    width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center",
                    display: "block",
                  }}
                />
              </div>
              <div style={{ padding: 12 }}>
                <h4 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "700", color: AURA_TEXT_DARK }}>{d.name}</h4>
                <p style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: AURA_PRIMARY }}>{d.price}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const header = {
  textAlign: "center",
  marginBottom: "40px",
};
