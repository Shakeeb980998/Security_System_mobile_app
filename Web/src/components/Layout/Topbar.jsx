import React, { useState, useEffect } from 'react';
import './TopBar.css';

const TopBar = ({ sidebarOpen, onToggleSidebar, user, onLogout }) => {
  const [notifications] = useState(3);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live time updates
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const formattedDate = currentTime.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
    setShowLogoutConfirm(false);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button 
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          ☰
        </button>
        
        <div className="breadcrumb">
          <span className="page-title">Dashboard</span>
          <span className="separator">/</span>
          <span className="current-page">Overview</span>
        </div>
      </div>

      <div className="topbar-center">
        <div className="datetime-display">
          <span className="time">{formattedTime}</span>
          <span className="date">{formattedDate}</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-actions">
          <button 
            className={`search-btn ${searchOpen ? 'active' : ''}`}
            onClick={() => setSearchOpen(!searchOpen)}
            title="Search"
          >
            🔍
          </button>

          <div className="notifications">
            <button className="notification-btn" title="Notifications">
              🔔
              {notifications > 0 && (
                <span className="notification-badge">{notifications}</span>
              )}
            </button>
          </div>

          <button 
            className="logout-btn"
            onClick={() => setShowLogoutConfirm(true)}
            title="Logout"
          >
            ⎋
          </button>

          <div className="user-menu">
            <div className="user-info">
              <span className="user-name">{user?.name || 'Administrator'}</span>
              <span className="user-role">{user?.role || 'Super Admin'}</span>
            </div>
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
          </div>

          <div className="system-status">
            <div className="status-indicator online" title="All systems operational">
              ●
            </div>
          </div>
        </div>
      </div>

      {searchOpen && (
        <div className="search-overlay">
          <div className="search-container">
            <input 
              type="text" 
              placeholder="Search threats, logs, users..."
              className="search-input"
              autoFocus
            />
            <button className="search-close" onClick={() => setSearchOpen(false)}>
              ✕
            </button>
          </div>
        </div>
      )}

      {showLogoutConfirm && (
        <div className="logout-confirm">
          <p>Are you sure you want to logout?</p>
          <div className="logout-actions">
            <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>
              Cancel
            </button>
            <button className="confirm-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default TopBar;