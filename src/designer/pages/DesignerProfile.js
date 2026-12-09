const designs = [
  { id: 1, name: "Lavender Gown", price: "₹4,999" },
  { id: 2, name: "Silk Saree", price: "₹7,499" },
  { id: 3, name: "Anarkali Dress", price: "₹5,999" },
];

export default function DesignerProfile() {
  return (
    <div style={page}>
      <div style={header}>
        <img
          src="https://i.pravatar.cc/120?img=32"
          alt="designer"
          style={avatar}
        />
        <h2>Riya Designs</h2>
        <p>Luxury ethnic & modern wear</p>
      </div>

      <div style={grid}>
        {designs.map((d) => (
          <div key={d.id} style={card}>
            <div style={imgBox}></div>
            <h4>{d.name}</h4>
            <p>{d.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const page = {
  minHeight: "100vh",
  background: "linear-gradient(135deg,#e6ddf2,#c7b8a3)",
  padding: "40px",
};

const header = {
  textAlign: "center",
  marginBottom: "40px",
};

const avatar = {
  borderRadius: "50%",
  marginBottom: "12px",
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
  gap: "24px",
};

const card = {
  background: "#fff",
  borderRadius: "16px",
  padding: "16px",
};

const imgBox = {
  height: "180px",
  background: "#ddd",
  borderRadius: "12px",
  marginBottom: "10px",
};
