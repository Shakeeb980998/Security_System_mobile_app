import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username || !formData.password) {
      setError('Please enter both username and password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Demo authentication - Replace with actual API
      if (formData.username === 'admin' && formData.password === 'SafeNET@2024') {
        const userData = {
          token: 'safenet-token-' + Date.now(),
          user: {
            id: 1,
            username: 'admin',
            name: 'System Administrator',
            role: 'super_admin',
            lastLogin: new Date().toLocaleString()
          }
        };
        
        localStorage.setItem('safenet_user', JSON.stringify(userData));
        localStorage.setItem('safenet_token', userData.token);
        
        onLogin(userData);
        navigate('/dashboard');
      } else {
        throw new Error('Invalid credentials. Please check your username and password.');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="floating-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
          <div className="shape shape-4"></div>
        </div>
        <div className="security-animation">
          <div className="shield"></div>
          <div className="ring ring-1"></div>
          <div className="ring ring-2"></div>
        </div>
      </div>
      
      <div className="login-card">
        <div className="login-header">
          <div className="logo">
            <div className="shield-icon">
              <div className="shield-inner"></div>
            </div>
            <h1>SafeNET</h1>
          </div>
          <h2>Secure Access Portal</h2>
          <p>Enterprise Security Management System</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="error-message">
              <span className="error-icon">⚠️</span>
              {error}
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="username">
              <span className="label-icon">👤</span>
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your username"
              disabled={loading}
              autoComplete="username"
              className={error ? 'error' : ''}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              <span className="label-icon">🔒</span>
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              disabled={loading}
              autoComplete="current-password"
              className={error ? 'error' : ''}
            />
          </div>

          <button 
            type="submit" 
            className={`login-button ${loading ? 'loading' : ''}`}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="button-spinner"></div>
                Authenticating...
              </>
            ) : (
              <>
                <span className="button-icon">🚀</span>
                Access System
              </>
            )}
          </button>

          <div className="forgot-password">
            <a href="#forgot" className="forgot-link">
              Forgot your password?
            </a>
          </div>
        </form>

        <div className="login-footer">
          <div className="security-info">
            <span className="security-badge">🔒 SSL Secured</span>
            <span className="security-badge">🛡️ 256-bit Encryption</span>
            <span className="security-badge">⚡ Zero Trust</span>
          </div>
          <p className="system-version">SafeNET v2.1 • Secure Access Gateway</p>
        </div>
      </div>
    </div>
  );
};

export default Login;