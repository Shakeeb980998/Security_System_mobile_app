import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import UserDetails from './pages/user-details';
import AlertDetails from './pages/alert-details';
import MostAlertAreas from './pages/most-alert-areas';
import CountryAnalysis from './pages/country-analysis';
import SafetyReports from './pages/safety-reports';
import AgeViseReport from './pages/age-vise-report';
import { authService } from './services/auth';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appVersion] = useState('2.1.0');

  useEffect(() => {
    const checkAuth = () => {
      try {
        const authenticated = authService.isAuthenticated();
        const userData = authService.getCurrentUser();
        
        setIsAuthenticated(authenticated);
        setUser(userData?.user || null);
      } catch (error) {
        console.error('Auth check error:', error);
        authService.logout();
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    const initializeApp = async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      checkAuth();
    };

    initializeApp();
  }, []);

  const handleLogin = async (userData) => {
    try {
      setIsAuthenticated(true);
      setUser(userData.user);
      
      localStorage.setItem('safenet_user', JSON.stringify(userData));
      localStorage.setItem('safenet_token', userData.token);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const handleLogout = () => {
    authService.logout();
    setIsAuthenticated(false);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="app-logo">
            <div className="shield-icon">
              <div className="shield-inner"></div>
            </div>
            <h1>SafeNET</h1>
          </div>
          <div className="loading-spinner"></div>
          <p className="loading-text">Initializing Secure Environment</p>
          <div className="loading-details">
            <span className="version">v{appVersion}</span>
            <span className="security-status">🔒 Security Initialized</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route 
            path="/login" 
            element={
              !isAuthenticated ? (
                <div className="full-screen-container">
                  <Login onLogin={handleLogin} />
                </div>
              ) : (
                <Navigate to="/dashboard" replace />
              )
            } 
          />
          
          {/* Protected Routes with Layout */}
          <Route 
            path="/*" 
            element={
              isAuthenticated && user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <Routes>
                    <Route path="/dashboard" element={<Dashboard user={user} />} />
                    <Route path="/user-details" element={<UserDetails user={user} onLogout={handleLogout} />} />
                    <Route path="/alert-details" element={<AlertDetails user={user} onLogout={handleLogout} />} />
                    <Route path="/most-alert-areas" element={<MostAlertAreas user={user} onLogout={handleLogout} />} />
                    <Route path="/country-analysis" element={<CountryAnalysis user={user} onLogout={handleLogout} />} />
                    <Route path="/safety-reports" element={<SafetyReports user={user} onLogout={handleLogout} />} />
                    <Route path="/age-vise-report" element={<AgeViseReport user={user} onLogout={handleLogout} />} />
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </Layout>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;