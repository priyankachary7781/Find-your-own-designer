import { toast } from "react-toastify";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import api from "../services/api";
import logo from "../logo.jpeg"; // adjust path if needed

export default function Signup() {
  const navigate = useNavigate();
  const role = new URLSearchParams(useLocation().search).get("role") || "customer";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.post("/auth/register", {
        name: form.name,
        email: form.email,
        password: form.password,
        role: role.toLowerCase() === "designer" ? "TAILOR" : "CUSTOMER",
      });
      localStorage.setItem("authToken", result.token);
      localStorage.setItem("authUser", JSON.stringify(result.user));
      window.dispatchEvent(new Event("authChanged"));
      toast.success("Account created successfully!");
      navigate(result.user.role === "TAILOR" ? "/requests" : "/customer/home");
    } catch (error) {
      toast.error(error.message || "Unable to create account");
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

        <h2>Create Account</h2>
        <p>Signing up as <b>{role}</b></p>

        <form onSubmit={handleSignup}>
          <input placeholder="Full Name" autoComplete="name" required style={input} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input placeholder="Email" type="email" autoComplete="email" required style={input} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <input placeholder="Password" type="password" autoComplete="new-password" minLength={8} required style={input} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <input placeholder="Confirm Password" type="password" autoComplete="new-password" minLength={8} required style={input} value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
          <button style={btn} disabled={submitting}>{submitting ? "Creating account..." : "Create Account"}</button>
        </form>

        {/* Login link */}
        <p style={loginText}>
          Already have an account?{" "}
          <span style={loginLink} onClick={() => navigate(`/login?role=${role}`)}>
            Login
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
  background: "rgb(205, 175, 235)",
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

const loginText = {
  marginTop: 16,
  fontSize: "14px",
  color: "#555",
  textAlign: "center"
};

const loginLink = {
  color: "#5A2D82",
  fontWeight: 600,
  cursor: "pointer"
};
