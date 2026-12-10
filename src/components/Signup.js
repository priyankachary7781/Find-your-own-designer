import { toast } from "react-toastify";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import api from "../services/api";

const AURA_PRIMARY = "#5A2D82";
const AURA_TEXT_DARK = "#3B165F";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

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
    <div style={{ minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center", background: `linear-gradient(135deg,#E8D9F3,#CBBF9A)`, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ background: "#fff", padding: 32, borderRadius: 20, width: "min(92vw, 400px)", boxShadow: "0 10px 30px rgba(0,0,0,.12)" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: "24px", fontWeight: "800", color: AURA_TEXT_DARK }}>Create Account</h2>
        <p style={{ margin: "0 0 24px", fontSize: "14px", color: AURA_TEXT_MUTED }}>Signing up as <b style={{ color: AURA_TEXT_DARK }}>{role}</b></p>

        <form onSubmit={handleSignup}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Full Name</label>
            <input placeholder="Full Name" autoComplete="name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Email</label>
            <input placeholder="Email" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Password</label>
            <input placeholder="Password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 24 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Confirm Password</label>
            <input placeholder="Confirm Password" type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <button style={{ width: "100%", padding: "12px", borderRadius: 14, border: "none", background: AURA_PRIMARY, color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: "15px", boxSizing: "border-box" }} disabled={submitting}>
            {submitting ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p style={{ marginTop: 20, fontSize: "14px", color: AURA_TEXT_MUTED, textAlign: "center" }}>
          Already have an account?{" "}
          <span style={{ color: AURA_PRIMARY, fontWeight: 600, cursor: "pointer" }} onClick={() => navigate(`/login?role=${role}`)}>
            Login
          </span>
        </p>
      </div>
    </div>
  );
}
