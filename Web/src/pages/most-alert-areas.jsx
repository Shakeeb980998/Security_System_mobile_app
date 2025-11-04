import React, { useState, useEffect } from 'react';
import './most-alert-areas.css';

const MostAlertAreas = ({ user, onLogout }) => {
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [riskLevelFilter, setRiskLevelFilter] = useState('all');
  const [stats, setStats] = useState({
    totalAlerts: 0,
    totalCities: 0,
    highRiskAreas: 0,
    totalDistricts: 0
  });

  // Sri Lankan districts and cities data
  const sriLankanDistricts = [
    'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
    'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
    'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
    'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
    'Monaragala', 'Ratnapura', 'Kegalle'
  ];

  useEffect(() => {
    fetchAlertAreas();
    fetchAreaStats();
  }, [timeRange, districtFilter, riskLevelFilter]);

  const fetchAlertAreas = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/alert-areas?timeRange=${timeRange}&district=${districtFilter}&riskLevel=${riskLevelFilter}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAreas(data.areas);
      } else {
        // Fallback to mock data
        setAreas(getMockAreas());
      }
    } catch (error) {
      console.error('Error fetching alert areas:', error);
      setAreas(getMockAreas());
    } finally {
      setLoading(false);
    }
  };

  const fetchAreaStats = async () => {
    try {
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/area-stats?timeRange=${timeRange}`, {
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
          totalAlerts: 1247,
          totalCities: 156,
          highRiskAreas: 18,
          totalDistricts: 25
        });
      }
    } catch (error) {
      console.error('Error fetching area stats:', error);
    }
  };

  const getMockAreas = () => {
    // Sri Lankan cities with realistic data
    return [
      { 
        city: 'Colombo', 
        district: 'Colombo', 
        alerts: 145, 
        trend: 'up', 
        riskLevel: 'high',
        population: 752993,
        alertRate: 19.3,
        lastAlert: new Date('2024-01-15T10:30:00')
      },
      { 
        city: 'Kandy', 
        district: 'Kandy', 
        alerts: 89, 
        trend: 'stable', 
        riskLevel: 'high',
        population: 125400,
        alertRate: 7.1,
        lastAlert: new Date('2024-01-14T15:45:00')
      },
      { 
        city: 'Galle', 
        district: 'Galle', 
        alerts: 67, 
        trend: 'up', 
        riskLevel: 'medium',
        population: 101749,
        alertRate: 6.6,
        lastAlert: new Date('2024-01-16T08:20:00')
      },
      { 
        city: 'Jaffna', 
        district: 'Jaffna', 
        alerts: 54, 
        trend: 'down', 
        riskLevel: 'medium',
        population: 88138,
        alertRate: 6.1,
        lastAlert: new Date('2024-01-13T11:15:00')
      },
      { 
        city: 'Negombo', 
        district: 'Gampaha', 
        alerts: 48, 
        trend: 'stable', 
        riskLevel: 'medium',
        population: 142136,
        alertRate: 3.4,
        lastAlert: new Date('2024-01-15T14:20:00')
      }
    ];
  };

  // FIXED: Return JSX elements instead of objects
  const getTrendIcon = (trend) => {
    const trendConfig = {
      up: { icon: '📈', color: '#e53e3e', label: 'Increasing' },
      down: { icon: '📉', color: '#38a169', label: 'Decreasing' },
      stable: { icon: '➡️', color: '#d69e2e', label: 'Stable' }
    };
    const config = trendConfig[trend] || trendConfig.stable;
    
    // Return JSX element, not the config object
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

  // FIXED: Return JSX elements instead of objects
  const getRiskBadge = (riskLevel) => {
    const config = {
      high: { class: 'high', text: '🔴 High Risk', color: '#e53e3e' },
      medium: { class: 'medium', text: '🟡 Medium Risk', color: '#d69e2e' },
      low: { class: 'low', text: '🟢 Low Risk', color: '#38a169' }
    };
    const riskConfig = config[riskLevel] || config.medium;
    
    // Return JSX element, not the config object
    return (
      <span className={`risk-badge ${riskConfig.class}`}>
        {riskConfig.text}
      </span>
    );
  };

  const calculateAlertRate = (alerts, population) => {
    return ((alerts / population) * 1000).toFixed(1); // Alerts per 1000 people
  };

  const exportToPDF = () => {
    // In a real application, this would generate an actual PDF
    const reportData = {
      title: 'Sri Lanka Alert Areas Report',
      generated: new Date().toLocaleString(),
      filters: {
        timeRange,
        district: districtFilter,
        riskLevel: riskLevelFilter
      },
      stats,
      areas
    };
    
    console.log('Exporting to PDF:', reportData);
    alert('PDF report generation started! This would download a PDF file in a real application.');
    
    // Simulate PDF download
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sri-lanka-alert-areas-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToExcel = () => {
    // In a real application, this would generate an actual Excel file
    const excelData = areas.map(area => ({
      'City': area.city,
      'District': area.district,
      'Alert Count': area.alerts,
      'Risk Level': area.riskLevel,
      'Trend': area.trend,
      'Population': area.population,
      'Alert Rate (per 1000)': area.alertRate,
      'Last Alert': new Date(area.lastAlert).toLocaleString()
    }));
    
    console.log('Exporting to Excel:', excelData);
    alert('Excel export started! This would download an Excel file in a real application.');
    
    // Simulate Excel download
    const csvContent = "data:text/csv;charset=utf-8," 
      + [Object.keys(excelData[0]), ...excelData.map(row => Object.values(row))]
        .map(e => e.join(","))
        .join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const a = document.createElement('a');
    a.href = encodedUri;
    a.download = `sri-lanka-alert-areas-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const generateReport = () => {
    const report = {
      title: "Sri Lanka Emergency Alert Analysis Report",
      date: new Date().toLocaleDateString(),
      summary: `Analysis of emergency alerts across ${stats.totalCities} cities in Sri Lanka`,
      keyFindings: [
        `Total Alerts: ${stats.totalAlerts}`,
        `High Risk Areas: ${stats.highRiskAreas}`,
        `Districts Covered: ${stats.totalDistricts}`
      ],
      topAreas: areas.slice(0, 5).map(area => ({
        city: area.city,
        district: area.district,
        alerts: area.alerts,
        riskLevel: area.riskLevel
      }))
    };
    
    alert(`Report Generated!\n\n${report.title}\nDate: ${report.date}\n\nSummary: ${report.summary}\n\nKey Findings:\n${report.keyFindings.join('\n')}`);
  };

  return (
    <div className="dashboard">
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🗺️ Sri Lanka Alert Areas</h1>
            <p>Geographical analysis of emergency alerts across Sri Lanka</p>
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
          {/* Statistics Section */}
          <div className="stats-section">
            <div className="stats-grid">
              <div className="stat-card area-stat">
                <div className="stat-icon">🚨</div>
                <div className="stat-info">
                  <h3>Total Alerts</h3>
                  <p className="stat-number">{stats.totalAlerts.toLocaleString()}</p>
                  <span className="stat-trend">Across Sri Lanka</span>
                </div>
              </div>
              <div className="stat-card area-stat">
                <div className="stat-icon">🏙️</div>
                <div className="stat-info">
                  <h3>Cities Covered</h3>
                  <p className="stat-number">{stats.totalCities}</p>
                  <span className="stat-trend">25 Districts</span>
                </div>
              </div>
              <div className="stat-card area-stat">
                <div className="stat-icon">🔴</div>
                <div className="stat-info">
                  <h3>High Risk Areas</h3>
                  <p className="stat-number">{stats.highRiskAreas}</p>
                  <span className="stat-trend">Requiring attention</span>
                </div>
              </div>
              <div className="stat-card area-stat">
                <div className="stat-icon">📊</div>
                <div className="stat-info">
                  <h3>Alert Rate</h3>
                  <p className="stat-number">6.8</p>
                  <span className="stat-trend">Per 1000 people</span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls Section */}
          <div className="controls-section">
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
              
              <div className="filter-group">
                <label>District:</label>
                <select 
                  value={districtFilter} 
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Districts</option>
                  {sriLankanDistricts.map(district => (
                    <option key={district} value={district}>{district}</option>
                  ))}
                </select>
              </div>
              
              <div className="filter-group">
                <label>Risk Level:</label>
                <select 
                  value={riskLevelFilter} 
                  onChange={(e) => setRiskLevelFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Risk Levels</option>
                  <option value="high">High Risk</option>
                  <option value="medium">Medium Risk</option>
                  <option value="low">Low Risk</option>
                </select>
              </div>
              
              <button onClick={fetchAlertAreas} className="refresh-btn">
                🔄 Refresh Data
              </button>
            </div>

            {/* Export Buttons */}
            <div className="export-section">
              <h3>Export Reports</h3>
              <div className="export-buttons">
                <button onClick={exportToPDF} className="export-btn pdf-btn">
                  📄 Export PDF
                </button>
                <button onClick={exportToExcel} className="export-btn excel-btn">
                  📊 Export Excel
                </button>
                <button onClick={generateReport} className="export-btn report-btn">
                  📋 Generate Report
                </button>
              </div>
            </div>
          </div>

          {/* Areas Ranking Section */}
          <div className="areas-section">
            <div className="section-header">
              <h2>Sri Lanka Alert Areas Ranking</h2>
              <span className="subtitle">
                Cities with highest emergency alert frequency - {areas.length} areas found
              </span>
            </div>

            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading alert areas data...</p>
              </div>
            ) : (
              <div className="areas-table-container">
                <table className="areas-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>City & District</th>
                      <th>Alert Statistics</th>
                      <th>Risk Analysis</th>
                      <th>Trend</th>
                      <th>Last Alert</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {areas.map((area, index) => (
                      <tr key={area.city} className="area-row">
                        <td>
                          <div className="area-rank">#{index + 1}</div>
                        </td>
                        <td>
                          <div className="area-location">
                            <h3>{area.city}</h3>
                            <span className="district">{area.district} District</span>
                            <div className="population">
                              👥 {area.population?.toLocaleString()} people
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="alert-stats">
                            <div className="alert-count-main">
                              <span className="count">{area.alerts}</span>
                              <span className="label">Total Alerts</span>
                            </div>
                            <div className="alert-rate">
                              <span className="rate-value">{area.alertRate}</span>
                              <span className="rate-label">per 1000 people</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="risk-analysis">
                            {getRiskBadge(area.riskLevel)}
                            <div className="risk-details">
                              <div className="risk-meter">
                                <div 
                                  className={`risk-fill ${area.riskLevel}`}
                                  style={{ 
                                    width: `${area.riskLevel === 'high' ? '90%' : area.riskLevel === 'medium' ? '60%' : '30%'}` 
                                  }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {/* FIXED: Directly call the function that returns JSX */}
                          {getTrendIcon(area.trend)}
                        </td>
                        <td>
                          <div className="last-alert">
                            {new Date(area.lastAlert).toLocaleDateString()}
                            <br />
                            <span className="time-ago">
                              {Math.floor((new Date() - new Date(area.lastAlert)) / (1000 * 60 * 60 * 24))} days ago
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="area-actions">
                            <button className="action-btn view-btn">
                              👁️ View
                            </button>
                            <button className="action-btn analyze-btn">
                              📊 Analyze
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && areas.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🗺️</div>
                <h3>No Alert Areas Found</h3>
                <p>No areas match your current filters. Try adjusting your search criteria.</p>
              </div>
            )}
          </div>

          {/* Map Visualization Section */}
          <div className="map-section">
            <div className="section-header">
              <h2>Sri Lanka Alert Distribution Map</h2>
              <span className="subtitle">Visual representation of alert hotspots across districts</span>
            </div>
            
            <div className="map-container">
              <div className="map-visualization">
                <div className="sri-lanka-map">
                  {/* Simplified Sri Lanka map with hotspots */}
                  <div className="map-base">
                    <div className="district-hotspot" style={{ top: '35%', left: '20%' }}>
                      <div className="hotspot-pulse high"></div>
                      <div className="hotspot-label">Colombo</div>
                    </div>
                    <div className="district-hotspot" style={{ top: '45%', left: '50%' }}>
                      <div className="hotspot-pulse high"></div>
                      <div className="hotspot-label">Kandy</div>
                    </div>
                    <div className="district-hotspot" style={{ top: '65%', left: '30%' }}>
                      <div className="hotspot-pulse medium"></div>
                      <div className="hotspot-label">Galle</div>
                    </div>
                    <div className="district-hotspot" style={{ top: '15%', left: '25%' }}>
                      <div className="hotspot-pulse medium"></div>
                      <div className="hotspot-label">Jaffna</div>
                    </div>
                    <div className="district-hotspot" style={{ top: '30%', left: '15%' }}>
                      <div className="hotspot-pulse medium"></div>
                      <div className="hotspot-label">Negombo</div>
                    </div>
                  </div>
                </div>
                
                <div className="map-legend">
                  <h4>Risk Level Legend</h4>
                  <div className="legend-items">
                    <div className="legend-item">
                      <div className="legend-color high"></div>
                      <span>High Risk (50+ alerts)</span>
                    </div>
                    <div className="legend-item">
                      <div className="legend-color medium"></div>
                      <span>Medium Risk (30-49 alerts)</span>
                    </div>
                    <div className="legend-item">
                      <div className="legend-color low"></div>
                      <span>Low Risk (1-29 alerts)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* District Summary Section */}
          <div className="district-summary">
            <div className="section-header">
              <h2>District-wise Summary</h2>
              <span className="subtitle">Alert distribution across Sri Lankan districts</span>
            </div>
            
            <div className="districts-grid">
              {sriLankanDistricts.slice(0, 12).map(district => (
                <div key={district} className="district-card">
                  <h4>{district}</h4>
                  <div className="district-stats">
                    <div className="district-alerts">
                      <span className="alert-count">
                        {Math.floor(Math.random() * 100) + 10}
                      </span>
                      <span className="alert-label">Alerts</span>
                    </div>
                    <div className="district-risk">
                      {getRiskBadge(Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MostAlertAreas;