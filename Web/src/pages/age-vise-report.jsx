import React, { useState, useEffect } from 'react';
import './age-vise-report.css';

const AgeViseReport = ({ user, onLogout }) => {
  const [ageData, setAgeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [selectedAgeGroup, setSelectedAgeGroup] = useState(null);
  const [detailedData, setDetailedData] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAgeData();
  }, []);

  const fetchAgeData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/admin/age-analysis', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setAgeData(data.data);
        setSummary(data.summary);
      } else {
        throw new Error(data.message || 'Failed to fetch age data');
      }
    } catch (error) {
      console.error('Error fetching age data:', error);
      setError(error.message);
      setAgeData([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchDetailedData = async (ageGroup) => {
    try {
      setError(null);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/admin/age-analysis/${ageGroup}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setDetailedData(data.data);
        setSelectedAgeGroup(ageGroup);
        setShowDetails(true);
      } else {
        throw new Error(data.message || 'Failed to fetch detailed data');
      }
    } catch (error) {
      console.error('Error fetching detailed data:', error);
      setError(error.message);
    }
  };

  const getRiskLevel = (risk) => {
    const config = {
      high: { class: 'high', color: '#e53e3e', label: 'HIGH RISK' },
      medium: { class: 'medium', color: '#dd6b20', label: 'MEDIUM RISK' },
      low: { class: 'low', color: '#38a169', label: 'LOW RISK' }
    };
    return config[risk] || config.medium;
  };

  const calculatePercentage = (value, total) => {
    return total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
  };

  const totalAlerts = ageData.reduce((sum, group) => sum + group.totalAlerts, 0);
  const totalUsers = ageData.reduce((sum, group) => sum + group.totalUsers, 0);

  return (
    <div className="dashboard">
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>👥 Age-wise Analysis</h1>
            <p>Real security analysis from database - Categorized by age groups</p>
          </div>
          <div className="header-right">
            <div className="user-info">
              <span className="user-email">{user?.email}</span>
              <button onClick={onLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </div>
      </header> */}

      <main className="dashboard-main">
        <div className="dashboard-content">
          {/* Error Display */}
          {error && (
            <div className="error-banner">
              <div className="error-content">
                <span className="error-icon">⚠️</span>
                <span className="error-message">{error}</span>
                <button onClick={fetchAgeData} className="retry-btn">Retry</button>
              </div>
            </div>
          )}

          {/* Overview Statistics */}
          <div className="overview-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-info">
                  <h3>Total Users</h3>
                  <p className="stat-number">
                    {summary?.totalUsers?.toLocaleString() || totalUsers.toLocaleString()}
                  </p>
                  <span className="data-source">REAL DATA</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🚨</div>
                <div className="stat-info">
                  <h3>Total Alerts</h3>
                  <p className="stat-number">
                    {summary?.totalAlerts?.toLocaleString() || totalAlerts.toLocaleString()}
                  </p>
                  <span className="data-source">FROM DATABASE</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📊</div>
                <div className="stat-info">
                  <h3>Age Groups</h3>
                  <p className="stat-number">
                    {summary?.totalAgeGroups || ageData.filter(g => g.totalUsers > 0).length}
                  </p>
                  <span className="data-source">ACTIVE GROUPS</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">⏱️</div>
                <div className="stat-info">
                  <h3>Data Status</h3>
                  <p className="stat-number" style={{ fontSize: '1.2rem' }}>
                    {summary ? 'LIVE' : 'LOADING'}
                  </p>
                  <span className="data-source">REAL-TIME</span>
                </div>
              </div>
            </div>
          </div>

          {/* Age Groups Analysis */}
          <div className="age-analysis-section">
            <div className="section-header">
              <h2>Real Age Group Analysis</h2>
              <span className="subtitle">
                Live security metrics from your database - No dummy data
              </span>
              <button onClick={fetchAgeData} className="refresh-btn" style={{ marginTop: '0.5rem' }}>
                🔄 Refresh Live Data
              </button>
            </div>

            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading real data from database...</p>
                <small>Fetching users and alerts information</small>
              </div>
            ) : ageData.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📊</div>
                <h3>No Data Available</h3>
                <p>No age analysis data found in the database.</p>
                <p>Make sure you have users and alerts in your system.</p>
                <button onClick={fetchAgeData} className="primary-btn">
                  Try Again
                </button>
              </div>
            ) : (
              <div className="age-groups-grid">
                {ageData.map((ageGroup) => {
                  if (ageGroup.totalUsers === 0) return null; // Skip empty groups
                  
                  const riskConfig = getRiskLevel(ageGroup.riskLevel);
                  return (
                    <div key={ageGroup.ageGroup} className="age-group-card">
                      <div className="age-group-header">
                        <h3>{ageGroup.ageGroup} Years</h3>
                        <span className={`risk-badge ${riskConfig.class}`}>
                          {riskConfig.label}
                        </span>
                      </div>
                      
                      <div className="age-group-stats">
                        <div className="main-stats">
                          <div className="stat-item">
                            <span className="stat-label">Total Users:</span>
                            <span className="stat-value">{ageGroup.totalUsers.toLocaleString()}</span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-label">Total Alerts:</span>
                            <span className="stat-value">{ageGroup.totalAlerts}</span>
                            <span className="stat-percentage">
                              ({calculatePercentage(ageGroup.totalAlerts, totalAlerts)}%)
                            </span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-label">Alert Rate:</span>
                            <span className="stat-value">{ageGroup.alertRate}/user</span>
                          </div>
                          <div className="stat-item">
                            <span className="stat-label">Avg Response:</span>
                            <span className="stat-value">{ageGroup.avgResponseTime}</span>
                          </div>
                        </div>

                        <div className="alert-breakdown">
                          <div className="breakdown-title">Real Alert Types:</div>
                          <div className="breakdown-bars">
                            <div className="breakdown-bar">
                              <div className="bar-label">
                                <span>🚨 Panic</span>
                                <span>{ageGroup.panicAlerts}</span>
                              </div>
                              <div className="bar-container">
                                <div 
                                  className="bar-fill panic" 
                                  style={{ width: `${calculatePercentage(ageGroup.panicAlerts, ageGroup.totalAlerts)}%` }}
                                ></div>
                              </div>
                            </div>
                            <div className="breakdown-bar">
                              <div className="bar-label">
                                <span>🏥 Medical</span>
                                <span>{ageGroup.medicalAlerts}</span>
                              </div>
                              <div className="bar-container">
                                <div 
                                  className="bar-fill medical" 
                                  style={{ width: `${calculatePercentage(ageGroup.medicalAlerts, ageGroup.totalAlerts)}%` }}
                                ></div>
                              </div>
                            </div>
                            <div className="breakdown-bar">
                              <div className="bar-label">
                                <span>🛡️ Security</span>
                                <span>{ageGroup.securityAlerts}</span>
                              </div>
                              <div className="bar-container">
                                <div 
                                  className="bar-fill security" 
                                  style={{ width: `${calculatePercentage(ageGroup.securityAlerts, ageGroup.totalAlerts)}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="age-group-actions">
                        <button 
                          className="action-btn detailed-btn"
                          onClick={() => fetchDetailedData(ageGroup.ageGroup)}
                        >
                          View Real Detailed Analysis
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detailed Analysis Modal */}
          {showDetails && detailedData && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h2>Real Detailed Analysis: {selectedAgeGroup} Years</h2>
                  <span className="data-source-badge">LIVE DATABASE DATA</span>
                  <button className="close-btn" onClick={() => setShowDetails(false)}>×</button>
                </div>
                <div className="modal-body">
                  <div className="detailed-stats">
                    <div className="stat-row">
                      <div className="stat-box">
                        <h4>👥 Total Users</h4>
                        <p className="stat-number">{detailedData.userCount}</p>
                        <small>Real users in database</small>
                      </div>
                      <div className="stat-box">
                        <h4>🚨 Total Alerts</h4>
                        <p className="stat-number">{detailedData.alertCount}</p>
                        <small>Actual alert records</small>
                      </div>
                      <div className="stat-box">
                        <h4>📈 Most Common</h4>
                        <p className="stat-number" style={{ textTransform: 'capitalize' }}>
                          {detailedData.mostCommonAlert.type}
                        </p>
                        <small>({detailedData.mostCommonAlert.count} alerts)</small>
                      </div>
                    </div>
                    
                    {/* Response Time Stats */}
                    <div className="stat-row">
                      <div className="stat-box">
                        <h4>⏱️ Avg Response</h4>
                        <p className="stat-number">{detailedData.responseTime?.average}</p>
                        <small>Real response time</small>
                      </div>
                      <div className="stat-box">
                        <h4>⚡ Fastest</h4>
                        <p className="stat-number">{detailedData.responseTime?.min}</p>
                        <small>Minimum response</small>
                      </div>
                      <div className="stat-box">
                        <h4>🐌 Slowest</h4>
                        <p className="stat-number">{detailedData.responseTime?.max}</p>
                        <small>Maximum response</small>
                      </div>
                    </div>
                    
                    <div className="recent-activity">
                      <h4>Recent Real Activity</h4>
                      <div className="activity-stats">
                        <div className="activity-item">
                          <span>Last 24 Hours:</span>
                          <span className="count">{detailedData.recentAlerts?.last24h || 0} real alerts</span>
                        </div>
                        <div className="activity-item">
                          <span>Last 7 Days:</span>
                          <span className="count">{detailedData.recentAlerts?.last7d || 0} real alerts</span>
                        </div>
                        <div className="activity-item">
                          <span>Last 30 Days:</span>
                          <span className="count">{detailedData.recentAlerts?.last30d || 0} real alerts</span>
                        </div>
                      </div>
                    </div>

                    <div className="alert-type-distribution">
                      <h4>Real Alert Type Distribution</h4>
                      <div className="distribution-bars">
                        {Object.entries(detailedData.alertTypes || {}).map(([type, count]) => (
                          <div key={type} className="distribution-bar">
                            <span className="type-label">{type}</span>
                            <div className="type-bar-container">
                              <div 
                                className={`type-bar ${type}`}
                                style={{ width: `${calculatePercentage(count, detailedData.alertCount)}%` }}
                              ></div>
                            </div>
                            <span className="type-count">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="close-modal-btn" onClick={() => setShowDetails(false)}>
                    Close Real Data View
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AgeViseReport;