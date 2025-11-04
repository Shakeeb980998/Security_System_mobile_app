import React, { useState } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import './Layout.css';

const Layout = ({ children, user, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="layout">
      <Sidebar 
        isOpen={sidebarOpen} 
        user={user} 
        onLogout={onLogout}
      />
      <div className="layout-main">
        <TopBar 
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          user={user}
        />
        <main className="main-content">
          <div className="content-wrapper">
            {children}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

// Footer Component
const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-left">
          <span>© 2024 SafeNET Security Platform. All rights reserved.</span>
        </div>
        <div className="footer-right">
          <span>v2.1.0</span>
          <span className="status-indicator">● Operational</span>
        </div>
      </div>
    </footer>
  );
};

export default Layout;