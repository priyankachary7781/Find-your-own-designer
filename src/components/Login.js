import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "../services/api";
import logo from "../logo.jpeg"; // adjust path if needed

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialRole = new URLSearchParams(location.search).get("role")?.toUpperCase();
  const [role, setRole] = useState(initialRole === "TAILOR" || initialRole === "DESIGNER" ? "TAILOR" : "CUSTOMER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await api.post("/auth/login", { email, password, role });
      localStorage.setItem("authToken", result.token);
      localStorage.setItem("authUser", JSON.stringify(result.user));
      window.dispatchEvent(new Event("authChanged"));
      toast.success("Logged in successfully!");
      navigate(result.user.role === "TAILOR" ? "/requests" : "/customer/home");
    } catch (error) {
      toast.error(error.message || "Unable to log in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={container}>
      <div style={box}>
        {/* Header with MYAPP + Logo */}
        <div style={header}>
          <span style={appName}>MY APP</span>
          <img src={logo} alt="logo" style={logoStyle} />
        </div>

        <h2>Welcome Back</h2>

        <form onSubmit={handleLogin}>
          <select aria-label="Account type" style={input} value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="CUSTOMER">Customer</option>
            <option value="TAILOR">Tailor / Designer</option>
          </select>
          <input placeholder="Email" type="email" autoComplete="email" required style={input} value={email} onChange={(event) => setEmail(event.target.value)} />
          <input placeholder="Password" type="password" autoComplete="current-password" required style={input} value={password} onChange={(event) => setPassword(event.target.value)} />
          <button style={btn} disabled={submitting}>{submitting ? "Logging in..." : "Log In"}</button>
        </form>

        {/* Sign Up link */}
        <p style={signupText}>
          Don’t have an account?{" "}
          <span style={signupLink} onClick={() => navigate("/signup")}>
            Sign Up
          </span>
        </p>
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

const box = {
  background: "#fff",
  padding: 30,
  borderRadius: 18,
  width: 360,
  boxShadow: "0 10px 30px rgba(0,0,0,.12)"
};

const header = {
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: 10,
  marginBottom: 20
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

const input = {
  width: "100%",
  padding: 12,
  marginTop: 12,
  borderRadius: 10,
  border: "1px solid #ccc"
};

const btn = {
  width: "100%",
  marginTop: 20,
  padding: 12,
  borderRadius: 999,
  border: "none",
  background: "#5A2D82",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
  transition: "transform 0.2s ease"
};

const signupText = {
  marginTop: 16,
  fontSize: "14px",
  color: "#555",
  textAlign: "center"
};

const signupLink = {
  color: "#5A2D82",
  fontWeight: 600,
  cursor: "pointer"
};
