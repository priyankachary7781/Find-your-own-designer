import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Icon, Avatar } from '../ui';
import logo from '../../logo.jpeg';
import { getStoredUser, logout, normalizeRole } from '../../auth/authSession';
import './Header.css';

export default function Header({ onMenuClick, user, isMobile = false }) {
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = [
    { id: 1, title: 'New order request', message: 'Bridal lehenga inquiry from Priya', time: '2 min ago', unread: true },
    { id: 2, title: 'Payment received', message: '₹15,000 for order #ORD-2024-001', time: '1 hour ago', unread: true },
    { id: 3, title: 'Delivery scheduled', message: 'Order #ORD-2024-003 out for delivery', time: '3 hours ago', unread: false },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

  const currentRole = normalizeRole(user?.role) || normalizeRole(getStoredUser()?.role);
  const isCustomer = currentRole === 'CUSTOMER';
  const brandPath = isCustomer ? '/customer/home' : '/home';
  const profilePath = isCustomer ? '/customer/profile' : '/profile';
  const editProfilePath = isCustomer ? '/customer/profile' : '/edit-profile';
  const settingsPath = isCustomer ? '/customer/settings' : '/settings';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="header" role="banner">
      <div className="header__left">
        {isMobile && onMenuClick && (
          <button
            className="header__menu-btn"
            type="button"
            onClick={onMenuClick}
            aria-label="Open menu"
            aria-expanded="false"
          >
            <Icon name="menu" size="md" />
          </button>
        )}

        <NavLink to={brandPath} className="header__brand" aria-label="AURA Home">
          <img
            src={logo}
            alt=""
            className="header__logo"
            width={40}
            height={40}
          />
          <span className="header__brand-text">AURA</span>
        </NavLink>
      </div>

      <div className="header__center">
        <div className="header__search" role="search">
          <Icon name="search" size="sm" className="header__search-icon" />
          <input
            type="search"
            placeholder="Search designers, styles, fabrics..."
            className="header__search-input"
            aria-label="Search"
          />
        </div>
      </div>

      <div className="header__right">
        <div className="header__actions">
          <div className="header__action-wrapper" ref={notificationsRef}>
            <button
              className="header__icon-btn"
              type="button"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              aria-expanded={notificationsOpen}
              aria-haspopup="true"
            >
              <Icon name="bell" size="md" />
              {unreadCount > 0 && (
                <span className="header__badge" aria-label={`${unreadCount} unread notifications`}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="header__dropdown header__dropdown--notifications" role="menu">
                <div className="header__dropdown-header">
                  <h3 className="header__dropdown-title">Notifications</h3>
                  {unreadCount > 0 && (
                    <button className="header__mark-read" type="button">Mark all read</button>
                  )}
                </div>
                <div className="header__dropdown-list" role="list">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`header__notification ${notification.unread ? 'header__notification--unread' : ''}`}
                      role="menuitem"
                    >
                      <div className="header__notification-content">
                        <h4 className="header__notification-title">{notification.title}</h4>
                        <p className="header__notification-message">{notification.message}</p>
                        <span className="header__notification-time">{notification.time}</span>
                      </div>
                      {notification.unread && (
                        <span className="header__notification-dot" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="header__action-wrapper" ref={profileRef}>
            <button
              className="header__avatar-btn"
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-label="User menu"
              aria-expanded={profileOpen}
              aria-haspopup="true"
            >
              <Avatar
                name={user?.name || 'User'}
                src={user?.profileImage}
                size="md"
                status="online"
              />
            </button>

            {profileOpen && (
              <div className="header__dropdown header__dropdown--profile" role="menu">
                <div className="header__user-info">
                  <Avatar
                    name={user?.name || 'User'}
                    src={user?.profileImage}
                    size="lg"
                  />
                  <div className="header__user-details">
                    <p className="header__user-name">{user?.name || 'Guest User'}</p>
                    <p className="header__user-email">{user?.email || 'user@example.com'}</p>
                  </div>
                </div>
                <div className="header__dropdown-divider" />
                <NavLink
                  to={profilePath}
                  className="header__dropdown-item"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                >
                  <Icon name="user" size="sm" />
                  <span>My Profile</span>
                </NavLink>
                <NavLink
                  to={editProfilePath}
                  className="header__dropdown-item"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                >
                  <Icon name="edit" size="sm" />
                  <span>Edit Profile</span>
                </NavLink>
                <NavLink
                  to={settingsPath}
                  className="header__dropdown-item"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                >
                  <Icon name="settings" size="sm" />
                  <span>Settings</span>
                </NavLink>
                <div className="header__dropdown-divider" />
                <button
                  className="header__dropdown-item header__dropdown-item--destructive"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  <Icon name="logout" size="sm" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}