import { useNavigate } from "react-router-dom";
import { FiUser, FiEdit3 } from "react-icons/fi";
import logo from "../logo.jpeg"; // adjust path if needed

export default function RoleSelect() {
  const navigate = useNavigate();

  return (
    <div style={container}>
      <div style={wrap}>
        <div style={card}>
          {/* Header: MY APP + Logo */}
          <div style={header}>
            <span style={appName}>MY APP</span>
            <img src={logo} alt="logo" style={logoStyle} />
          </div>

          {/* Role Buttons */}
          <div style={buttonGroup}>
            <div
              style={roleButton}
              onClick={() => navigate("/signup?role=customer")}
              onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
              onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              <FiUser size={24} />
              <div>
                <h3 style={roleTitle}>I’m a Customer</h3>
                <p style={roleText}>Find designers & shop curated styles</p>
              </div>
            </div>

            <div
              style={roleButton}
              onClick={() => navigate("/signup?role=designer")}
              onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
              onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              <FiEdit3 size={24} />
              <div>
                <h3 style={roleTitle}>I’m a Designer</h3>
                <p style={roleText}>Showcase work & connect with clients</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* STYLES */
const container = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg,#E8D9F3,#CBBF9A)"
};

const wrap = {
  width: 420,
  display: "flex",
  flexDirection: "column",
  gap: 18
};

const card = {
  display: "flex",
  flexDirection: "column",
  gap: 24,
  background: "#fff",
  padding: 28,
  borderRadius: 18,
  boxShadow: "0 10px 30px rgba(0,0,0,.12)"
};

const header = {
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: 12
};

const appName = {
  fontSize: "20px",
  fontWeight: "700",
  color: "#3B165F"
};

const logoStyle = {
  height: "48px",
  width: "48px",
  borderRadius: "50%",
  objectFit: "cover"
};

const buttonGroup = {
  display: "flex",
  flexDirection: "column",
  gap: 16
};

const roleButton = {
  display: "flex",
  gap: 16,
  alignItems: "center",
  background: "#F5F5F5",
  padding: "16px 20px",
  borderRadius: "12px",
  cursor: "pointer",
  border: "2px solid #E0D4F0",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  boxShadow: "0 4px 10px rgba(0,0,0,0.08)"
};

const roleTitle = {
  margin: 0,
  fontSize: "16px",
  fontWeight: "600",
  color: "#3B165F"
};

const roleText = {
  margin: 0,
  fontSize: "12px",
  color: "#5A2D82"
};
