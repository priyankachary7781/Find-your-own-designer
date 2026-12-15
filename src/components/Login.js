import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "../services/api";
import {
  SESSION_EXPIRED_REASON,
  clearPendingRedirect,
  consumePendingRedirect,
  getPendingRedirect,
  getRedirectReason,
  sanitizeRedirect,
  setAuthState,
} from "../auth/authSession";

const AURA_PRIMARY = "#663AA3";
const AURA_TEXT_DARK = "#3B1E52";
const AURA_TEXT_MUTED = "#6b6b8a";
const AURA_BORDER = "#e3d8f2";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialRole = searchParams.get("role")?.toUpperCase();
  const sessionExpired =
    location.state?.reason === SESSION_EXPIRED_REASON ||
    searchParams.get("reason") === SESSION_EXPIRED_REASON ||
    getRedirectReason() === SESSION_EXPIRED_REASON;
  const intendedDestination = location.state?.from || searchParams.get("redirect") || getPendingRedirect();
  const [role, setRole] = useState(initialRole === "TAILOR" || initialRole === "DESIGNER" ? "TAILOR" : "CUSTOMER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await api.post("/auth/login", { email, password, role });
      const storedDestination = consumePendingRedirect();
      const destination = sanitizeRedirect(
        location.state?.from || searchParams.get("redirect") || storedDestination,
        result.user.role
      );
      clearPendingRedirect();
      setAuthState(result.token, result.user);
      toast.success("Logged in successfully!");
      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(error.message || "Unable to log in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center", background: `linear-gradient(135deg,#EDE1FA,#D9C6F5)`, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      <div style={{ background: "#fff", padding: 32, borderRadius: 20, width: "min(92vw, 400px)", boxShadow: "0 10px 30px rgba(0,0,0,.12)" }}>
        <h2 style={{ margin: "0 0 24px", fontSize: "24px", fontWeight: "800", color: AURA_TEXT_DARK }}>Welcome Back</h2>

        {sessionExpired && (
          <p role="alert" style={{ margin: "0 0 16px", padding: "10px 14px", borderRadius: 12, background: "#FBE9E7", border: `1px solid #EFC3C3`, color: "#B3261E", fontSize: "14px" }}>
            Your session has expired. Please log in again.
          </p>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Account type</label>
            <select aria-label="Account type" value={role} onChange={(event) => setRole(event.target.value)} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }}>
              <option value="CUSTOMER">Customer</option>
              <option value="TAILOR">Tailor / Designer</option>
            </select>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Email</label>
            <input placeholder="Email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 24 }}>
            <label style={{ fontSize: "13px", fontWeight: "600", color: AURA_TEXT_DARK }}>Password</label>
            <input placeholder="Password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} style={{
              width: "100%", padding: "10px 14px", height: 44,
              borderRadius: 12, border: `1px solid ${AURA_BORDER}`,
              background: "#fff", fontSize: "14px", color: AURA_TEXT_DARK,
              boxSizing: "border-box", outline: "none",
            }} />
          </div>

          <button style={{ width: "100%", padding: "12px", borderRadius: 14, border: "none", background: AURA_PRIMARY, color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: "15px", boxSizing: "border-box" }} disabled={submitting}>
            {submitting ? "Logging in…" : "Log In"}
          </button>
        </form>

        <p style={{ marginTop: 20, fontSize: "14px", color: AURA_TEXT_MUTED, textAlign: "center" }}>
          Don’t have an account?{" "}
          <span style={{ color: AURA_PRIMARY, fontWeight: 600, cursor: "pointer" }} onClick={() => navigate(`/signup?role=${role === "TAILOR" ? "designer" : "customer"}`, { state: intendedDestination ? { from: intendedDestination } : undefined })}>
            Sign Up
          </span>
        </p>
      </div>
    </div>
  );
}
