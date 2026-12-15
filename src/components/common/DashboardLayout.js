import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import './DashboardLayout.css';

export default function DashboardLayout({ items, outletContext }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
        setOverlayVisible(false);
      } else {
        setSidebarOpen(true);
        setOverlayVisible(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleMenuClick = () => {
    const newOpen = !sidebarOpen;
    setSidebarOpen(newOpen);
    setOverlayVisible(newOpen && isMobile);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
    setOverlayVisible(false);
  };

  const navItems = items.map((item) => ({
    ...item,
    iconComponent: item.iconComponent || getIconForRoute(item.path),
  }));

  return (
    <div className="dashboard-layout">
      <Sidebar
        items={navItems}
        isOpen={sidebarOpen}
        onToggle={handleMenuClick}
        activityMap={outletContext?.activityMap || {}}
      />

      {isMobile && overlayVisible && (
        <div
          className="sidebar-overlay sidebar-overlay--visible"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <div className={`dashboard-layout__content${sidebarOpen && !isMobile ? " dashboard-layout__content--sidebar-open" : ""}${!sidebarOpen && !isMobile ? " dashboard-layout__content--sidebar-collapsed" : ""}`}>
        <Header
          onMenuClick={handleMenuClick}
          user={outletContext?.user}
          isMobile={isMobile}
        />
        <main className="dashboard-layout__main" role="main">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}

function getIconForRoute(path) {
  const iconMap = {
    '/home': 'home',
    '/customer/home': 'home',
    '/wishlist': 'heart',
    '/customer/wishlist': 'heart',
    '/smart-calendar': 'calendar',
    '/messages': 'message',
    '/customer/messages': 'message',
    '/profile': 'user',
    '/customer/profile': 'user',
    '/my-orders': 'package',
    '/customer/orders': 'package',
    '/requests': 'file',
    '/edit-profile': 'edit',
  };

  for (const [route, icon] of Object.entries(iconMap)) {
    if (path === route || path.startsWith(route + '/')) {
      return icon;
    }
  }
  return 'grid';
}