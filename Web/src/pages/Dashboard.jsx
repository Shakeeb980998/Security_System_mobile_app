import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const Dashboard = ({ user, onLogout }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      
      const data = await response.json();
      if (data.success) {
        setDashboardData(data.data);
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: true, 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getAlertTypeColor = (type) => {
    const colors = {
      panic: '#e53e3e',
      medical: '#38a169',
      security: '#3182ce',
      other: '#718096'
    };
    return colors[type] || colors.other;
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#e53e3e',
      resolved: '#38a169',
      cancelled: '#718096',
      generating: '#dd6b20',
      completed: '#38a169',
      failed: '#e53e3e'
    };
    return colors[status] || colors.active;
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading real-time dashboard data...</p>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="dashboard-error">
        <h2>Unable to load dashboard</h2>
        <p>Please check your connection and try again</p>
        <button className="retry-button" onClick={fetchDashboardData}>
          Retry
        </button>
      </div>
    );
  }

  const { overview, realTimeStats, distributions, trends, recentActivity, performance } = dashboardData;

  return (
    <div className="dashboard">
      {/* Header */}
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🚀 SafeNET Dashboard</h1>
            <p>Real-time Security Monitoring & Analytics</p>
          </div>
          <div className="header-right">
            <div className="time-display">
              {formatTime(currentTime)}
            </div>
            <div className="date-display">
              {formatDate(currentTime)}
            </div>
            <div className="user-info">
              <span className="user-email">{user?.email}</span>
              <button onClick={onLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </div>
      </header> */}

      {/* Navigation */}
      {/* <nav className="dashboard-nav">
        <div className="nav-tabs">
          <button className="nav-tab active">Overview</button>
          <button className="nav-tab">Analytics</button>
          <button className="nav-tab">Reports</button>
          <button className="nav-tab">Settings</button>
        </div>
      </nav> */}

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Overview Statistics */}
        <section className="overview-section">
          <h2 className="section-title">System Overview</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon user-icon">👥</div>
              <div className="stat-info">
                <h3>Total Users</h3>
                <p className="stat-number">{overview.totalUsers.toLocaleString()}</p>
                <span className="stat-trend positive">
                  +{realTimeStats.newUsers24h} today
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon complaint-icon">🚨</div>
              <div className="stat-info">
                <h3>Security Alerts</h3>
                <p className="stat-number">{overview.totalAlerts.toLocaleString()}</p>
                <span className="stat-trend negative">
                  {realTimeStats.activeAlerts} active
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon request-icon">📊</div>
              <div className="stat-info">
                <h3>Active Sessions</h3>
                <p className="stat-number">{overview.activeSessions.toLocaleString()}</p>
                <span className="stat-trend neutral">
                  {realTimeStats.avgSessionDuration}m avg
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon revenue-icon">⏱️</div>
              <div className="stat-info">
                <h3>Avg Response Time</h3>
                <p className="stat-number">{realTimeStats.avgResponseTime}m</p>
                <span className="stat-trend positive">
                  Real-time data
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon efficiency-icon">📋</div>
              <div className="stat-info">
                <h3>Safety Reports</h3>
                <p className="stat-number">{overview.totalReports.toLocaleString()}</p>
                <span className="stat-trend neutral">
                  {performance.reportGeneration} generated
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon district-icon">📞</div>
              <div className="stat-info">
                <h3>Emergency Contacts</h3>
                <p className="stat-number">{overview.totalContacts.toLocaleString()}</p>
                <span className="stat-trend positive">
                  System ready
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Charts Section */}
        <section className="charts-section">
          <div className="chart-row">
            {/* Alert Type Distribution */}
            <div className="chart-card">
              <div className="chart-header">
                <h3>Alert Type Distribution</h3>
                <p>Real-time breakdown of security alerts by type</p>
              </div>
              <div className="chart-container">
                <div className="distribution-chart">
                  {Object.entries(distributions.alertTypes).map(([type, count]) => (
                    <div key={type} className="distribution-item">
                      <div className="distribution-bar">
                        <div 
                          className="bar-fill"
                          style={{
                            width: `${(count / overview.totalAlerts) * 100}%`,
                            backgroundColor: getAlertTypeColor(type)
                          }}
                        ></div>
                      </div>
                      <div className="distribution-info">
                        <span className="type-name" style={{ color: getAlertTypeColor(type) }}>
                          {type.toUpperCase()}
                        </span>
                        <span className="type-count">{count} alerts</span>
                        <span className="type-percentage">
                          {((count / overview.totalAlerts) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* System Status */}
            <div className="chart-card">
              <div className="chart-header">
                <h3>System Status</h3>
                <p>Current system performance metrics</p>
              </div>
              <div className="chart-container">
                <div className="status-grid">
                  <div className="status-item">
                    <div className="status-indicator operational"></div>
                    <div className="status-info">
                      <span className="status-name">System Uptime</span>
                      <span className="status-value">{overview.systemUptime}</span>
                    </div>
                  </div>
                  <div className="status-item">
                    <div className="status-indicator operational"></div>
                    <div className="status-info">
                      <span className="status-name">Database</span>
                      <span className="status-value">Connected</span>
                    </div>
                  </div>
                  <div className="status-item">
                    <div className="status-indicator operational"></div>
                    <div className="status-info">
                      <span className="status-name">API Services</span>
                      <span className="status-value">Running</span>
                    </div>
                  </div>
                  <div className="status-item">
                    <div className={`status-indicator ${realTimeStats.activeAlerts > 0 ? 'warning' : 'operational'}`}></div>
                    <div className="status-info">
                      <span className="status-name">Active Alerts</span>
                      <span className="status-value">{realTimeStats.activeAlerts}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Section */}
        <section className="bottom-section">
          {/* Recent Activity */}
          <div className="activity-card">
            <div className="card-header">
              <h3>Recent Security Activity</h3>
              <p>Latest alerts and system events</p>
            </div>
            <div className="activity-list">
              {recentActivity.alerts.map((alert) => (
                <div key={alert.id} className="activity-item">
                  <div 
                    className="activity-icon"
                    style={{ color: getAlertTypeColor(alert.type) }}
                  >
                    {alert.type === 'panic' ? '🚨' : alert.type === 'medical' ? '🏥' : '🛡️'}
                  </div>
                  <div className="activity-content">
                    <p className="activity-message">
                      <strong style={{ color: getAlertTypeColor(alert.type) }}>
                        {alert.type.toUpperCase()}
                      </strong> alert in {alert.location}
                    </p>
                    <span className="activity-time">
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div 
                    className="status-badge"
                    style={{ 
                      backgroundColor: getStatusColor(alert.status),
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    {alert.status}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* User Demographics */}
          <div className="status-card">
            <div className="card-header">
              <h3>User Demographics</h3>
              <p>Age and gender distribution</p>
            </div>
            <div className="demographics-grid">
              <div className="demographic-section">
                <h4>Age Groups</h4>
                {Object.entries(distributions.userAgeGroups).map(([group, count]) => (
                  <div key={group} className="demographic-item">
                    <span className="demographic-label">{group} years</span>
                    <div className="demographic-bar-container">
                      <div 
                        className="demographic-bar"
                        style={{
                          width: `${(count / overview.totalUsers) * 100}%`,
                          backgroundColor: '#667eea'
                        }}
                      ></div>
                    </div>
                    <span className="demographic-count">{count}</span>
                  </div>
                ))}
              </div>
              
              <div className="demographic-section">
                <h4>Gender Distribution</h4>
                {Object.entries(distributions.userGender).map(([gender, count]) => (
                  <div key={gender} className="demographic-item">
                    <span className="demographic-label">{gender}</span>
                    <div className="demographic-bar-container">
                      <div 
                        className="demographic-bar"
                        style={{
                          width: `${(count / overview.totalUsers) * 100}%`,
                          backgroundColor: '#764ba2'
                        }}
                      ></div>
                    </div>
                    <span className="demographic-count">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Additional Metrics */}
        <section className="metrics-section">
          <div className="metrics-grid">
            <div className="metric-card">
              <h4>📈 Daily Alert Trends</h4>
              <div className="trend-chart">
                {Object.entries(trends.dailyAlerts).map(([date, count]) => (
                  <div key={date} className="trend-bar">
                    <div 
                      className="trend-fill"
                      style={{ height: `${(count / Math.max(...Object.values(trends.dailyAlerts))) * 60}px` }}
                    ></div>
                    <span className="trend-label">{new Date(date).getDate()}</span>
                    <span className="trend-value">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="metric-card">
              <h4>📍 District-wise Alerts</h4>
              <div className="district-list">
                {Object.entries(distributions.districtAlerts)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 5)
                  .map(([district, count]) => (
                    <div key={district} className="district-item">
                      <span className="district-name">{district}</span>
                      <span className="district-count">{count} alerts</span>
                    </div>
                  ))
                }
              </div>
            </div>

            <div className="metric-card">
              <h4>📋 Recent Reports</h4>
              <div className="reports-list">
                {recentActivity.reports.map((report) => (
                  <div key={report.id} className="report-item">
                    <div className="report-info">
                      <strong>{report.title}</strong>
                      <span className="report-type">{report.type}</span>
                    </div>
                    <div 
                      className="report-status"
                      style={{ color: getStatusColor(report.status) }}
                    >
                      {report.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;