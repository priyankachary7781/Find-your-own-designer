import { NavLink, useNavigate } from 'react-router-dom';
import { Icon } from '../ui';
import { getStoredUser, logout, normalizeRole } from '../../auth/authSession';
import './Sidebar.css';

export default function Sidebar({ items, isOpen, onToggle, activityMap = {}, className = '' }) {
  const navigate = useNavigate();

  const settingsPath = normalizeRole(getStoredUser()?.role) === "CUSTOMER" ? "/customer/settings" : "/settings";

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  return (
    <aside
      className={`sidebar ${isOpen ? 'sidebar--open' : 'sidebar--collapsed'} ${className}`.trim()}
      style={{ width: isOpen ? 'var(--layout-sidebar-width)' : 'var(--layout-sidebar-collapsed-width)' }}
      aria-label="Main navigation"
    >
      <button
        className="sidebar__toggle"
        type="button"
        onClick={onToggle}
        aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-expanded={isOpen}
      >
        <Icon name={isOpen ? 'chevronLeft' : 'chevronRight'} size="md" />
      </button>

      <nav className="sidebar__nav" aria-label="Dashboard navigation">
        <ul className="sidebar__menu">
          {items.map((item) => {
            const activityCount = activityMap[item.name] || 0;
            const isActive = item.exact ? window.location.pathname === item.path : window.location.pathname.startsWith(item.path);

            return (
              <li key={item.name} className="sidebar__menu-item">
                <NavLink
                  to={item.path}
                  end={item.exact}
                  className={({ isActive: navActive }) =>
                    `sidebar__link ${navActive ? 'sidebar__link--active' : ''}`.trim()
                  }
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="sidebar__icon-wrapper" aria-hidden="true">
                    {item.icon && (
                      <img
                        src={item.icon}
                        alt=""
                        className="sidebar__icon-image"
                        loading="lazy"
                      />
                    )}
                    {item.iconComponent && <Icon name={item.iconComponent} size="md" />}
                    {activityCount > 0 && (
                      <span className="sidebar__badge" aria-label={`${activityCount} notifications`}>
                        {activityCount > 99 ? '99+' : activityCount}
                      </span>
                    )}
                  </span>
                  <span className="sidebar__label" style={{ display: isOpen ? 'block' : 'none' }}>
                    {item.label || item.name}
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar__footer" style={{ display: isOpen ? 'block' : 'none' }}>
        <div className="sidebar__divider" />
        <NavLink to={settingsPath} className="sidebar__link sidebar__link--footer">
          <span className="sidebar__icon-wrapper" aria-hidden="true">
            <Icon name="settings" size="md" />
          </span>
          <span className="sidebar__label">Settings</span>
        </NavLink>
        <button
          type="button"
          className="sidebar__link sidebar__link--footer"
          onClick={handleLogout}
          style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
        >
          <span className="sidebar__icon-wrapper" aria-hidden="true">
            <Icon name="logout" size="md" />
          </span>
          <span className="sidebar__label">Logout</span>
        </button>
      </div>
    </aside>
  );
}