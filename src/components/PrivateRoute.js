import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  AUTH_CHANGED_EVENT,
  SESSION_EXPIRED_REASON,
  classifyPath,
  clearAuthState,
  getAuthState,
  homeForRole,
  normalizeRole,
  setPendingRedirect,
  setRedirectReason,
} from "../auth/authSession";

export default function PrivateRoute({ children, element = null, allowedRoles, role }) {
  const location = useLocation();
  const [, setTick] = useState(0);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const bump = () => setTick((tick) => tick + 1);
    window.addEventListener(AUTH_CHANGED_EVENT, bump);
    window.addEventListener("pageshow", bump);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, bump);
      window.removeEventListener("pageshow", bump);
    };
  }, []);

  const auth = getAuthState();
  const from = `${location.pathname}${location.search || ""}`;

  let required = (allowedRoles || (role ? [role] : [])).map(normalizeRole).filter(Boolean);
  if (!required.length) {
    const classification = classifyPath(location.pathname);
    if (classification === "CUSTOMER" || classification === "TAILOR") {
      required = [classification];
    }
  }

  const authStatus = auth.status;
  const authRole = auth.role;

  useEffect(() => {
    if (authStatus === "expired") {
      setSessionExpired(true);
      setPendingRedirect(from);
      setRedirectReason(SESSION_EXPIRED_REASON);
      clearAuthState();
    } else if (authStatus === "unauthenticated") {
      setPendingRedirect(from);
    }
  }, [authStatus, from]);

  if (authStatus === "expired" || (sessionExpired && authStatus !== "authenticated")) {
    return <Navigate to="/login" replace state={{ from, reason: SESSION_EXPIRED_REASON }} />;
  }

  if (authStatus !== "authenticated") {
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (required.length && !required.includes(authRole)) {
    return <Navigate to={homeForRole(authRole)} replace state={{ from, reason: "insufficient-role" }} />;
  }

  if (element) return element;
  return children || <Outlet />;
}
