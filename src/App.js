import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./services/api";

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
import Messages from "./designer/pages/Messages";
import Profile from "./designer/pages/Profile";
import EditProfile from "./designer/pages/EditProfile";
import MyOrders from "./designer/pages/MyOrders";
import Requests from "./designer/pages/Requests";
import Layout from "./designer/pages/Layout";
import { ToastContainer } from "react-toastify";

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState({
    name: "",
    location: "",
    capabilities: [],
  });

  useEffect(() => {
    const loadProfile = () => {
      if (!localStorage.getItem("authToken")) {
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
      <div className={darkMode ? "dark-theme" : ""}>
        <ToastContainer position="top-right" autoClose={2500} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover draggable pauseOnFocusLoss />
        <Routes>
          {/* Splash / Landing */}
          <Route path="/" element={<Splash />} />

          {/* Public Route for Explore */}
          <Route path="/explore" element={<Explore />} />

          {/* Persistent App Layout */}
          <Route element={<Layout darkMode={darkMode} setDarkMode={setDarkMode} />}>
            <Route path="/home" element={<Home />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/smart-calendar" element={<SmartCalendar />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/profile" element={<Profile user={user} />} />
            <Route path="/my-orders" element={<MyOrders />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/edit-profile" element={<EditProfile user={user} setUser={setUser} darkMode={darkMode} setDarkMode={setDarkMode} />} />
            <Route path="/designer/:id" element={<DesignerProfile />} />
          </Route>

          <Route path="/customer" element={<CustomerLayout />}>
            <Route index element={<CustomerHome />} />
            <Route path="home" element={<CustomerHome />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="orders" element={<MyOrders />} />
            <Route path="messages" element={<Messages />} />
            <Route path="profile" element={<CustomerProfile />} />
          </Route>

          {/* Auth Flow */}
          <Route path="/auth" element={<RoleSelect />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
