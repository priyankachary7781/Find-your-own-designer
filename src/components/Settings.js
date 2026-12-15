import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Avatar } from "./ui";
import { decodeJwtPayload, getStoredToken, getStoredUser, logout, normalizeRole } from "../auth/authSession";
import { toImageUrl } from "../utils/imageAsset";
import "./Settings.css";

function roleLabel(role) {
  return normalizeRole(role) === "TAILOR" ? "Tailor / Designer" : "Customer";
}

export default function Settings() {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const role = normalizeRole(storedUser?.role);
  const [user, setUser] = useState(storedUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .get("/profile/me")
      .then(({ user: currentUser }) => setUser({ ...currentUser, profileImage: toImageUrl(currentUser.profileImage) }))
      .catch(() => setError("Unable to load account details. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const payload = decodeJwtPayload(getStoredToken());
  const expiresAt = payload && typeof payload.exp === "number" ? new Date(payload.exp * 1000) : null;

  const profilePath = role === "CUSTOMER" ? "/customer/profile" : "/profile";
  const editProfilePath = role === "CUSTOMER" ? "/customer/profile" : "/edit-profile";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="page-header__heading">Settings</h1>
          <p className="page-header__subtitle">Manage your account and session.</p>
        </div>
      </div>

      {loading ? (
        <div className="loading-state" role="status">
          <div className="loading-state__spinner" aria-hidden="true" />
          <p className="loading-state__text">Loading settings…</p>
        </div>
      ) : error ? (
        <div className="error-state" role="alert">
          <div className="error-state__icon" aria-hidden="true">!</div>
          <h2 className="error-state__title">Unable to load settings</h2>
          <p className="error-state__description">{error}</p>
          <div className="error-state__action">
            <button type="button" className="settings-btn settings-btn--primary" onClick={loadProfile}>
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="settings-card" aria-labelledby="settings-account-title">
            <h2 id="settings-account-title" className="settings-card__title">Account</h2>
            <div className="settings-account">
              <Avatar name={user?.name || "User"} src={user?.profileImage} size="lg" status="online" />
              <dl className="settings-account__details">
                <div>
                  <dt>Name</dt>
                  <dd>{user?.name || "—"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{user?.email || "—"}</dd>
                </div>
                <div>
                  <dt>Account type</dt>
                  <dd>{roleLabel(user?.role || role)}</dd>
                </div>
                {user?.phone ? (
                  <div>
                    <dt>Phone</dt>
                    <dd>{user.phone}</dd>
                  </div>
                ) : null}
                {user?.location ? (
                  <div>
                    <dt>Location</dt>
                    <dd>{user.location}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </section>

          <section className="settings-card" aria-labelledby="settings-profile-title">
            <h2 id="settings-profile-title" className="settings-card__title">Profile</h2>
            <p className="settings-card__text">Update how you appear to customers and designers across AURA.</p>
            <div className="settings-actions">
              <Link to={profilePath} className="settings-btn settings-btn--primary">View Profile</Link>
              <Link to={editProfilePath} className="settings-btn">Edit Profile</Link>
            </div>
          </section>

          <section className="settings-card" aria-labelledby="settings-session-title">
            <h2 id="settings-session-title" className="settings-card__title">Session</h2>
            <p className="settings-card__text">
              {expiresAt
                ? `You are signed in on this device. This session expires on ${expiresAt.toLocaleDateString()} at ${expiresAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
                : "You are signed in on this device."}
            </p>
            <div className="settings-actions">
              <button type="button" className="settings-btn settings-btn--danger" onClick={handleLogout}>
                Log Out
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
