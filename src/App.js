import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./services/api";
import PrivateRoute from "./components/PrivateRoute";
import { SESSION_EXPIRED_EVENT, SESSION_EXPIRED_REASON, getAuthState, getStoredToken, homeForRole } from "./auth/authSession";

// Pages
import Home from "./designer/pages/Home";
import CustomerHome from "./customer/pages/CustomerHome";
import CustomerProfile from "./customer/pages/CustomerProfile";
import CustomerLayout from "./customer/pages/CustomerLayout";
import Splash from "./components/Splash";
import Explore from "./components/Explore";
import RoleSelect from "./components/RoleSelect";
import Signup from "./components/Signup";
import Login from "./components/Login";
import DesignerProfile from "./designer/pages/DesignerProfile";
import Wishlist from "./designer/pages/Wishlist";
import SmartCalendar from "./designer/pages/SmartCalendar";
import CustomerSmartCalendar from "./customer/pages/SmartCalendar";
import Messages from "./designer/pages/Messages";
import Profile from "./designer/pages/Profile";
import EditProfile from "./designer/pages/EditProfile";
import MyOrders from "./designer/pages/MyOrders";
import Requests from "./designer/pages/Requests";
import Settings from "./components/Settings";
import Layout from "./designer/pages/Layout";
import { ToastContainer } from "react-toastify";

function SessionExpiredRedirect() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = (event) => {
      if (location.pathname !== "/login") {
        navigate("/login", {
          replace: true,
          state: { from: event.detail?.from || undefined, reason: SESSION_EXPIRED_REASON },
        });
      }
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handler);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handler);
  }, [location.pathname, navigate]);

  return null;
}

function UnknownRouteRedirect() {
  const auth = getAuthState();
  if (auth.isAuthenticated) {
    return <Navigate to={homeForRole(auth.role)} replace />;
  }
  return <Navigate to="/" replace />;
}

function App() {
  const [user, setUser] = useState({
    name: "",
    location: "",
    capabilities: [],
  });

  useEffect(() => {
    const loadProfile = () => {
      if (!getStoredToken()) {
        setUser({ name: "", location: "", capabilities: [] });
        return;
      }
      api.get("/profile/me").then(({ user: currentUser, tailorProfile }) => {
        setUser({
          ...currentUser,
          location: tailorProfile?.location || currentUser.location || "",
          bio: tailorProfile?.bio || currentUser.bio || "",
          businessName: tailorProfile?.businessName || "",
          specialization: tailorProfile?.specialization || [],
          serviceTypes: tailorProfile?.serviceTypes || [],
          startingPrice: tailorProfile?.startingPrice || 0,
          priceRange: tailorProfile?.priceRange || {},
          rating: tailorProfile?.rating || 0,
          reviewCount: tailorProfile?.reviewCount || 0,
          coordinates: tailorProfile?.coordinates,
          portfolioImages: tailorProfile?.portfolioImages || [],
          capabilities: tailorProfile?.specialization || [],
        });
      }).catch(() => {});
    };
    loadProfile();
    window.addEventListener("authChanged", loadProfile);
    return () => window.removeEventListener("authChanged", loadProfile);
  }, []);

  return (
    <BrowserRouter>
      <SessionExpiredRedirect />
      <div className="app-root">
        <ToastContainer position="top-right" autoClose={2500} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover draggable pauseOnFocusLoss />
        <Routes>
          {/* Splash / Landing */}
          <Route path="/" element={<Splash />} />

          {/* Public Route for Explore */}
          <Route path="/explore" element={<Explore />} />

          {/* Public designer profile */}
          <Route path="/designer/:id" element={<DesignerProfile />} />

          {/* Persistent App Layout */}
          <Route element={<PrivateRoute allowedRoles={["TAILOR"]} />}>
            <Route element={<Layout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/smart-calendar" element={<SmartCalendar />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/profile" element={<Profile user={user} />} />
              <Route path="/profile/:id" element={<Profile user={user} />} />
              <Route path="/my-orders" element={<MyOrders />} />
              <Route path="/requests" element={<Requests />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/edit-profile" element={<EditProfile user={user} setUser={setUser} />} />
            </Route>
          </Route>

          <Route element={<PrivateRoute allowedRoles={["CUSTOMER"]} />}>
            <Route path="/customer" element={<CustomerLayout />}>
              <Route index element={<CustomerHome />} />
              <Route path="home" element={<CustomerHome />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="orders" element={<MyOrders />} />
              <Route path="messages" element={<Messages />} />
              <Route path="profile" element={<CustomerProfile />} />
              <Route path="settings" element={<Settings />} />
              <Route path="smart-calendar" element={<CustomerSmartCalendar />} />
            </Route>
          </Route>

          {/* Auth Flow */}
          <Route path="/auth" element={<RoleSelect />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />

          {/* Unknown paths never render a blank screen */}
          <Route path="*" element={<UnknownRouteRedirect />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
