import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';

const Sidebar = ({ isOpen, user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { icon: '📊', label: 'Dashboard', path: '/dashboard' },
    { icon: '👤', label: 'User Details', path: '/user-details' },
    { icon: '🚨', label: 'Alert Details', path: '/alert-details' },
    { icon: '📍', label: 'Most Alert Areas', path: '/most-alert-areas' },
    { icon: '🌍', label: 'Country Analysis', path: '/country-analysis' },
    { icon: '📋', label: 'Safety Reports', path: '/safety-reports' },
    { icon: '📈', label: 'Age vise Report', path: '/age-vise-report' }
  ];

  const handleNavigation = (path) => {
    navigate(path);
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        {isOpen ? (
          <div className="logo">
            <div className="logo-icon">🛡️</div>
            <span className="logo-text">SafeNET</span>
          </div>
        ) : (
          <div className="logo-mini">🛡️</div>
        )}
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item, index) => (
          <button
            key={index}
            className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
            onClick={() => handleNavigation(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            {isOpen && <span className="nav-label">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        {isOpen ? (
          <div className="admin-info">
            <div className="admin-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="admin-details">
              <div className="admin-name">{user?.name || 'Administrator'}</div>
              <div className="admin-role">{user?.role || 'Super Admin'}</div>
            </div>
            <button 
              className="logout-btn"
              onClick={onLogout}
              title="Logout"
            >
              🚪
            </button>
          </div>
        ) : (
          <div className="admin-avatar-mini">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;