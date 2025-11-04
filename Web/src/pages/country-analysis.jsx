import React, { useState, useEffect } from 'react';
import './country-analysis.css';

const CountryAnalysis = ({ user, onLogout }) => {
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [timeRange, setTimeRange] = useState('30d');
  const [stats, setStats] = useState({
    totalDistricts: 0,
    totalAlerts: 0,
    avgResponseTime: '0m',
    highRiskDistricts: 0
  });

  useEffect(() => {
    fetchDistrictData();
    fetchDistrictStats();
  }, [timeRange]);

  const fetchDistrictData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/district-analysis?timeRange=${timeRange}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDistricts(data.districts);
      } else {
        // Fallback to mock data
        setDistricts(getMockDistricts());
      }
    } catch (error) {
      console.error('Error fetching district data:', error);
      setDistricts(getMockDistricts());
    } finally {
      setLoading(false);
    }
  };

  const fetchDistrictStats = async () => {
    try {
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/district-stats?timeRange=${timeRange}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
      } else {
        // Fallback to mock stats
        setStats({
          totalDistricts: 25,
          totalAlerts: 2847,
          avgResponseTime: '2.3m',
          highRiskDistricts: 8
        });
      }
    } catch (error) {
      console.error('Error fetching district stats:', error);
    }
  };

  const getMockDistricts = () => {
    // Sri Lankan districts with realistic data
    return [
      {
        name: 'Colombo',
        code: 'CO',
        totalAlerts: 456,
        activeAlerts: 23,
        panicAlerts: 234,
        medicalAlerts: 156,
        securityAlerts: 66,
        avgResponseTime: '2.1m',
        riskLevel: 'high',
        population: 2529249,
        area: '699 km²',
        cities: ['Colombo', 'Dehiwala-Mount Lavinia', 'Moratuwa', 'Sri Jayawardenepura Kotte'],
        lastAlert: new Date('2024-01-15T10:30:00'),
        alertTrend: 'up'
      },
      {
        name: 'Gampaha',
        code: 'GA',
        totalAlerts: 389,
        activeAlerts: 18,
        panicAlerts: 198,
        medicalAlerts: 145,
        securityAlerts: 46,
        avgResponseTime: '2.4m',
        riskLevel: 'high',
        population: 2401543,
        area: '1,387 km²',
        cities: ['Gampaha', 'Negombo', 'Kelaniya', 'Wattala'],
        lastAlert: new Date('2024-01-14T15:45:00'),
        alertTrend: 'stable'
      },
      {
        name: 'Kalutara',
        code: 'KT',
        totalAlerts: 267,
        activeAlerts: 12,
        panicAlerts: 134,
        medicalAlerts: 98,
        securityAlerts: 35,
        avgResponseTime: '2.8m',
        riskLevel: 'medium',
        population: 1271262,
        area: '1,598 km²',
        cities: ['Kalutara', 'Panadura', 'Horana', 'Beruwala'],
        lastAlert: new Date('2024-01-16T08:20:00'),
        alertTrend: 'up'
      },
      {
        name: 'Kandy',
        code: 'KD',
        totalAlerts: 245,
        activeAlerts: 15,
        panicAlerts: 128,
        medicalAlerts: 87,
        securityAlerts: 30,
        avgResponseTime: '3.1m',
        riskLevel: 'medium',
        population: 1401543,
        area: '1,940 km²',
        cities: ['Kandy', 'Gampola', 'Nawalapitiya', 'Kadugannawa'],
        lastAlert: new Date('2024-01-13T11:15:00'),
        alertTrend: 'down'
      },
      {
        name: 'Galle',
        code: 'GL',
        totalAlerts: 198,
        activeAlerts: 8,
        panicAlerts: 102,
        medicalAlerts: 67,
        securityAlerts: 29,
        avgResponseTime: '3.2m',
        riskLevel: 'medium',
        population: 1063777,
        area: '1,652 km²',
        cities: ['Galle', 'Ambalangoda', 'Hikkaduwa', 'Elpitiya'],
        lastAlert: new Date('2024-01-12T16:45:00'),
        alertTrend: 'stable'
      },
      {
        name: 'Matara',
        code: 'MT',
        totalAlerts: 167,
        activeAlerts: 6,
        panicAlerts: 85,
        medicalAlerts: 62,
        securityAlerts: 20,
        avgResponseTime: '3.5m',
        riskLevel: 'medium',
        population: 814048,
        area: '1,283 km²',
        cities: ['Matara', 'Weligama', 'Dikwella', 'Akuressa'],
        lastAlert: new Date('2024-01-11T13:20:00'),
        alertTrend: 'down'
      },
      {
        name: 'Kurunegala',
        code: 'KG',
        totalAlerts: 156,
        activeAlerts: 5,
        panicAlerts: 78,
        medicalAlerts: 58,
        securityAlerts: 20,
        avgResponseTime: '4.1m',
        riskLevel: 'low',
        population: 1614877,
        area: '4,816 km²',
        cities: ['Kurunegala', 'Kuliyapitiya', 'Narammala', 'Pannala'],
        lastAlert: new Date('2024-01-10T09:30:00'),
        alertTrend: 'stable'
      },
      {
        name: 'Jaffna',
        code: 'JF',
        totalAlerts: 142,
        activeAlerts: 4,
        panicAlerts: 71,
        medicalAlerts: 52,
        securityAlerts: 19,
        avgResponseTime: '4.3m',
        riskLevel: 'low',
        population: 583378,
        area: '1,025 km²',
        cities: ['Jaffna', 'Chavakachcheri', 'Point Pedro', 'Nallur'],
        lastAlert: new Date('2024-01-09T14:15:00'),
        alertTrend: 'down'
      }
    ];
  };

  const getRiskBadge = (riskLevel) => {
    const config = {
      high: { class: 'high', text: '🔴 High Risk', color: '#e53e3e' },
      medium: { class: 'medium', text: '🟡 Medium Risk', color: '#d69e2e' },
      low: { class: 'low', text: '🟢 Low Risk', color: '#38a169' }
    };
    const riskConfig = config[riskLevel] || config.medium;
    
    return (
      <span className={`risk-badge ${riskConfig.class}`}>
        {riskConfig.text}
      </span>
    );
  };

  const getTrendIcon = (trend) => {
    const trendConfig = {
      up: { icon: '📈', color: '#e53e3e', label: 'Increasing' },
      down: { icon: '📉', color: '#38a169', label: 'Decreasing' },
      stable: { icon: '➡️', color: '#d69e2e', label: 'Stable' }
    };
    const config = trendConfig[trend] || trendConfig.stable;
    
    return (
      <div className="trend-indicator">
        <span 
          className="trend-icon"
          style={{ color: config.color }}
          title={config.label}
        >
          {config.icon}
        </span>
        <span className="trend-label">{config.label}</span>
      </div>
    );
  };

  const calculateAlertRate = (alerts, population) => {
    return ((alerts / population) * 1000).toFixed(1); // Alerts per 1000 people
  };

  const exportDistrictReport = (district) => {
    const reportData = {
      title: `District Analysis Report - ${district.name}`,
      generated: new Date().toLocaleString(),
      district: district,
      statistics: {
        alertRate: calculateAlertRate(district.totalAlerts, district.population),
        panicPercentage: ((district.panicAlerts / district.totalAlerts) * 100).toFixed(1),
        medicalPercentage: ((district.medicalAlerts / district.totalAlerts) * 100).toFixed(1),
        securityPercentage: ((district.securityAlerts / district.totalAlerts) * 100).toFixed(1)
      }
    };
    
    console.log('Exporting district report:', reportData);
    alert(`Report for ${district.name} generated! This would download a PDF in a real application.`);
  };

  const viewDistrictDetails = (district) => {
    setSelectedDistrict(district);
    // In a real app, this would open a modal or navigate to details page
    alert(`Viewing details for ${district.name} District\n\nPopulation: ${district.population.toLocaleString()}\nArea: ${district.area}\nMajor Cities: ${district.cities.join(', ')}`);
  };

  return (
    <div className="dashboard">
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🏛️ Sri Lanka District Analysis</h1>
            <p>Comprehensive security analysis across Sri Lankan districts</p>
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
          {/* Sri Lanka Overview */}
          <div className="srilanka-overview">
            <div className="stats-grid">
              <div className="stat-card district-stat">
                <div className="stat-icon">🏛️</div>
                <div className="stat-info">
                  <h3>Districts Covered</h3>
                  <p className="stat-number">{stats.totalDistricts}</p>
                  <span className="stat-trend">Across Sri Lanka</span>
                </div>
              </div>
              <div className="stat-card district-stat">
                <div className="stat-icon">🚨</div>
                <div className="stat-info">
                  <h3>Total Alerts</h3>
                  <p className="stat-number">{stats.totalAlerts.toLocaleString()}</p>
                  <span className="stat-trend">Nationwide alerts</span>
                </div>
              </div>
              <div className="stat-card district-stat">
                <div className="stat-icon">⏱️</div>
                <div className="stat-info">
                  <h3>Avg Response</h3>
                  <p className="stat-number">{stats.avgResponseTime}</p>
                  <span className="stat-trend">National average</span>
                </div>
              </div>
              <div className="stat-card district-stat">
                <div className="stat-icon">🔴</div>
                <div className="stat-info">
                  <h3>High Risk</h3>
                  <p className="stat-number">{stats.highRiskDistricts}</p>
                  <span className="stat-trend">Districts</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filters Section */}
          <div className="filters-section">
            <div className="filter-group">
              <label>Time Range:</label>
              <select 
                value={timeRange} 
                onChange={(e) => setTimeRange(e.target.value)}
                className="filter-select"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="1y">Last Year</option>
              </select>
            </div>
            <button onClick={fetchDistrictData} className="refresh-btn">
              🔄 Refresh Data
            </button>
          </div>

          {/* Districts Grid */}
          <div className="districts-section">
            <div className="section-header">
              <h2>District Performance Analysis</h2>
              <span className="subtitle">
                Detailed security metrics and alert analysis by district - {districts.length} districts
              </span>
            </div>

            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading district analysis data...</p>
              </div>
            ) : (
              <div className="districts-grid">
                {districts.map((district) => {
                  const alertRate = calculateAlertRate(district.totalAlerts, district.population);
                  
                  return (
                    <div key={district.code} className="district-card">
                      <div className="district-header">
                        <div className="district-flag">
                          {district.code}
                        </div>
                        <div className="district-name">
                          <h3>{district.name} District</h3>
                          <div className="district-meta">
                            <span className="population">👥 {district.population.toLocaleString()}</span>
                            <span className="area">📐 {district.area}</span>
                          </div>
                        </div>
                        <div className="district-risk">
                          {getRiskBadge(district.riskLevel)}
                        </div>
                      </div>
                      
                      <div className="district-stats">
                        <div className="stat-row">
                          <span className="stat-label">Total Alerts:</span>
                          <span className="stat-value">{district.totalAlerts}</span>
                        </div>
                        <div className="stat-row">
                          <span className="stat-label">Active Alerts:</span>
                          <span className="stat-value active">{district.activeAlerts}</span>
                        </div>
                        <div className="stat-row">
                          <span className="stat-label">Alert Rate:</span>
                          <span className="stat-value rate">{alertRate}/1000</span>
                        </div>
                        <div className="stat-row">
                          <span className="stat-label">Avg Response:</span>
                          <span className="stat-value">{district.avgResponseTime}</span>
                        </div>
                      </div>

                      <div className="alert-breakdown">
                        <div className="breakdown-header">
                          <span>Alert Type Distribution</span>
                        </div>
                        <div className="breakdown-bars">
                          <div className="breakdown-bar">
                            <div className="bar-label">
                              <span className="type panic">🚨 Panic</span>
                              <span className="count">{district.panicAlerts}</span>
                            </div>
                            <div className="bar-container">
                              <div 
                                className="bar-fill panic" 
                                style={{ 
                                  width: `${(district.panicAlerts / district.totalAlerts) * 100}%` 
                                }}
                              ></div>
                            </div>
                          </div>
                          <div className="breakdown-bar">
                            <div className="bar-label">
                              <span className="type medical">🏥 Medical</span>
                              <span className="count">{district.medicalAlerts}</span>
                            </div>
                            <div className="bar-container">
                              <div 
                                className="bar-fill medical" 
                                style={{ 
                                  width: `${(district.medicalAlerts / district.totalAlerts) * 100}%` 
                                }}
                              ></div>
                            </div>
                          </div>
                          <div className="breakdown-bar">
                            <div className="bar-label">
                              <span className="type security">🛡️ Security</span>
                              <span className="count">{district.securityAlerts}</span>
                            </div>
                            <div className="bar-container">
                              <div 
                                className="bar-fill security" 
                                style={{ 
                                  width: `${(district.securityAlerts / district.totalAlerts) * 100}%` 
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="district-trend">
                        <div className="trend-info">
                          <span className="trend-label">Alert Trend:</span>
                          {getTrendIcon(district.alertTrend)}
                        </div>
                        <div className="last-alert">
                          Last alert: {new Date(district.lastAlert).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="district-cities">
                        <div className="cities-label">Major Cities:</div>
                        <div className="cities-list">
                          {district.cities.slice(0, 3).map((city, index) => (
                            <span key={index} className="city-tag">{city}</span>
                          ))}
                          {district.cities.length > 3 && (
                            <span className="city-more">+{district.cities.length - 3} more</span>
                          )}
                        </div>
                      </div>

                      <div className="district-actions">
                        <button 
                          onClick={() => viewDistrictDetails(district)}
                          className="action-btn detailed-btn"
                        >
                          👁️ View Details
                        </button>
                        <button 
                          onClick={() => exportDistrictReport(district)}
                          className="action-btn report-btn"
                        >
                          📊 Generate Report
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && districts.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🏛️</div>
                <h3>No District Data Available</h3>
                <p>No district analysis data found for the selected time range.</p>
              </div>
            )}
          </div>

          {/* Regional Comparison */}
          <div className="comparison-section">
            <div className="section-header">
              <h2>Provincial Comparison</h2>
              <span className="subtitle">Alert statistics across Sri Lankan provinces</span>
            </div>
            <div className="comparison-chart">
              <div className="chart-container">
                <div className="chart-bars">
                  <div className="chart-bar" style={{ height: '90%' }}>
                    <span>Western</span>
                    <div className="bar-value">1,112 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '70%' }}>
                    <span>Central</span>
                    <div className="bar-value">856 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '65%' }}>
                    <span>Southern</span>
                    <div className="bar-value">789 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '50%' }}>
                    <span>Northern</span>
                    <div className="bar-value">567 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '45%' }}>
                    <span>Eastern</span>
                    <div className="bar-value">512 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '40%' }}>
                    <span>North Western</span>
                    <div className="bar-value">456 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '35%' }}>
                    <span>North Central</span>
                    <div className="bar-value">398 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '30%' }}>
                    <span>Uva</span>
                    <div className="bar-value">345 alerts</div>
                  </div>
                  <div className="chart-bar" style={{ height: '25%' }}>
                    <span>Sabaragamuwa</span>
                    <div className="bar-value">289 alerts</div>
                  </div>
                </div>
                <p className="chart-title">Alert Distribution by Province</p>
              </div>
            </div>
          </div>

          {/* Risk Distribution */}
          <div className="risk-distribution">
            <div className="section-header">
              <h2>Risk Level Distribution</h2>
              <span className="subtitle">Overview of district risk levels across Sri Lanka</span>
            </div>
            <div className="risk-cards">
              <div className="risk-card high">
                <div className="risk-icon">🔴</div>
                <div className="risk-info">
                  <h3>High Risk Districts</h3>
                  <p className="risk-count">{districts.filter(d => d.riskLevel === 'high').length}</p>
                  <p className="risk-description">Require immediate attention</p>
                </div>
              </div>
              <div className="risk-card medium">
                <div className="risk-icon">🟡</div>
                <div className="risk-info">
                  <h3>Medium Risk Districts</h3>
                  <p className="risk-count">{districts.filter(d => d.riskLevel === 'medium').length}</p>
                  <p className="risk-description">Monitor closely</p>
                </div>
              </div>
              <div className="risk-card low">
                <div className="risk-icon">🟢</div>
                <div className="risk-info">
                  <h3>Low Risk Districts</h3>
                  <p className="risk-count">{districts.filter(d => d.riskLevel === 'low').length}</p>
                  <p className="risk-description">Stable situation</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CountryAnalysis;