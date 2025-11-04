import React, { useState, useEffect } from 'react';
import './safety-reports.css';

const SafetyReports = ({ user, onLogout }) => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    timeRange: '30d',
    district: 'all',
    alertType: 'all'
  });
  const [showGenerator, setShowGenerator] = useState(false);

  useEffect(() => {
    fetchReports();
    fetchStats();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/admin/safety-reports?limit=20', {
         headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      
      if (data.success) {
        setReports(data.reports);
      } else {
        console.error('Failed to fetch reports:', data.message);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/admin/safety-reports/stats', {
         headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      
      if (data.success) {
        setStats(data.stats);
      } else {
        console.error('Failed to fetch stats:', data.message);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const generateReport = async (type, customTitle = '') => {
    try {
      setGenerating(true);
      const token = localStorage.getItem('token');
      
      console.log('🔄 Starting report generation...', { type, filters });
      
      const response = await fetch('http://localhost:3000/api/admin/safety-reports/generate', {
        method: 'POST',
           headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          ...filters,
          customTitle
        })
      });

      const data = await response.json();
      
      if (data.success) {
        alert('✅ Report generation started! It will be available shortly.');
        setShowGenerator(false);
        // Refresh reports after a delay to show the new generating report
        setTimeout(fetchReports, 2000);
        setTimeout(fetchStats, 3000);
      } else {
        alert('❌ Error generating report: ' + data.message);
      }
    } catch (error) {
      console.error('Generate report error:', error);
      alert('❌ Error generating report. Please check console for details.');
    } finally {
      setGenerating(false);
    }
  };

  const downloadReport = async (reportId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/admin/safety-reports/${reportId}/download`, {
        method: 'POST',
         headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      const data = await response.json();
      
      if (data.success) {
        // Create and download JSON file with real report data
        const reportData = data.report.reportData || { message: 'No data available' };
        const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${data.report.title.replace(/[^a-z0-9]/gi, '_')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Refresh to update download count
        setTimeout(fetchReports, 500);
        setTimeout(fetchStats, 1000);
      } else {
        alert('❌ Download failed: ' + data.message);
      }
    } catch (error) {
      alert('❌ Error downloading report');
      console.error('Download error:', error);
    }
  };

  const getReportTypeIcon = (type) => {
    const icons = {
      monthly: '📅',
      analytical: '📊',
      performance: '⚡',
      district: '🗺️',
      emergency: '🚨',
      custom: '🎛️'
    };
    return icons[type] || '📋';
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      generating: { text: 'Generating', class: 'generating', icon: '🔄' },
      completed: { text: 'Completed', class: 'completed', icon: '✅' },
      failed: { text: 'Failed', class: 'failed', icon: '❌' }
    };
    
    const config = statusConfig[status] || statusConfig.generating;
    return (
      <span className={`status-badge ${config.class}`}>
        {config.icon} {config.text}
      </span>
    );
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getReportStats = () => {
    if (!stats) return { totalReports: 0, totalDownloads: 0, recentReports: 0, reportUsers: 0 };
    
    return {
      totalReports: stats.totalReports || 0,
      totalDownloads: stats.totalDownloads || 0,
      recentReports: stats.recentReports || 0,
      reportUsers: stats.reportUsers || 0
    };
  };

  const reportStats = getReportStats();

  return (
    <div className="dashboard">
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>📊 Safety Analytics & Reports</h1>
            <p>Comprehensive security insights and data analysis</p>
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
          {/* Statistics Overview */}
          <div className="stats-overview">
            <div className="stats-grid">
              <div className="stat-card primary">
                <div className="stat-icon">📋</div>
                <div className="stat-info">
                  <h3>Total Reports</h3>
                  <p className="stat-number">{reportStats.totalReports}</p>
                  <span className="stat-trend">Real-time data</span>
                </div>
              </div>
              <div className="stat-card success">
                <div className="stat-icon">📥</div>
                <div className="stat-info">
                  <h3>Total Downloads</h3>
                  <p className="stat-number">{reportStats.totalDownloads}</p>
                  <span className="stat-trend">All time downloads</span>
                </div>
              </div>
              <div className="stat-card warning">
                <div className="stat-icon">🔄</div>
                <div className="stat-info">
                  <h3>Recent Reports</h3>
                  <p className="stat-number">{reportStats.recentReports}</p>
                  <span className="stat-trend">Last 30 days</span>
                </div>
              </div>
              <div className="stat-card info">
                <div className="stat-icon">👥</div>
                <div className="stat-info">
                  <h3>Report Users</h3>
                  <p className="stat-number">{reportStats.reportUsers}</p>
                  <span className="stat-trend">Active generators</span>
                </div>
              </div>
            </div>
          </div>

          {/* Report Generator */}
          <div className="generation-section">
            <div className="section-header">
              <div className="header-main">
                <h2>📈 Generate New Report</h2>
                <button 
                  className={`toggle-btn ${showGenerator ? 'active' : ''}`}
                  onClick={() => setShowGenerator(!showGenerator)}
                >
                  {showGenerator ? '▲ Hide' : '▼ Show'} Generator
                </button>
              </div>
              <span className="subtitle">Create customized safety and security analysis reports</span>
            </div>
            
            {showGenerator && (
              <div className="report-generator">
                <div className="generator-filters">
                  <div className="filter-group">
                    <label>Time Range</label>
                    <select 
                      value={filters.timeRange}
                      onChange={(e) => setFilters({...filters, timeRange: e.target.value})}
                    >
                      <option value="7d">Last 7 Days</option>
                      <option value="30d">Last 30 Days</option>
                      <option value="90d">Last 90 Days</option>
                      <option value="1y">Last 1 Year</option>
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label>District</label>
                    <select 
                      value={filters.district}
                      onChange={(e) => setFilters({...filters, district: e.target.value})}
                    >
                      <option value="all">All Districts</option>
                      <option value="Colombo">Colombo</option>
                      <option value="Kandy">Kandy</option>
                      <option value="Galle">Galle</option>
                      <option value="Jaffna">Jaffna</option>
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label>Alert Type</label>
                    <select 
                      value={filters.alertType}
                      onChange={(e) => setFilters({...filters, alertType: e.target.value})}
                    >
                      <option value="all">All Types</option>
                      <option value="panic">Panic</option>
                      <option value="medical">Medical</option>
                      <option value="security">Security</option>
                    </select>
                  </div>
                </div>

                <div className="report-types-grid">
                  <div className="report-type-card" onClick={() => !generating && generateReport('monthly')}>
                    <div className="type-icon">📅</div>
                    <h3>Monthly Overview</h3>
                    <p>Comprehensive monthly security summary and trends</p>
                    <div className="card-meta">
                      <span>⏱️ ~30s generation</span>
                      <span>📊 15+ metrics</span>
                    </div>
                    <button disabled={generating} className="generate-btn">
                      {generating ? '🔄 Generating...' : '🚀 Generate'}
                    </button>
                  </div>
                  
                  <div className="report-type-card" onClick={() => !generating && generateReport('analytical')}>
                    <div className="type-icon">📊</div>
                    <h3>Analytical Deep Dive</h3>
                    <p>Advanced analytics and pattern recognition</p>
                    <div className="card-meta">
                      <span>⏱️ ~45s generation</span>
                      <span>📈 25+ insights</span>
                    </div>
                    <button disabled={generating} className="generate-btn">
                      {generating ? '🔄 Generating...' : '🚀 Generate'}
                    </button>
                  </div>
                  
                  <div className="report-type-card" onClick={() => !generating && generateReport('performance')}>
                    <div className="type-icon">⚡</div>
                    <h3>Performance Metrics</h3>
                    <p>Response times and system performance analysis</p>
                    <div className="card-meta">
                      <span>⏱️ ~25s generation</span>
                      <span>🎯 KPI tracking</span>
                    </div>
                    <button disabled={generating} className="generate-btn">
                      {generating ? '🔄 Generating...' : '🚀 Generate'}
                    </button>
                  </div>
                  
                  <div className="report-type-card" onClick={() => !generating && generateReport('district')}>
                    <div className="type-icon">🗺️</div>
                    <h3>District Analysis</h3>
                    <p>Geographical distribution and risk mapping</p>
                    <div className="card-meta">
                      <span>⏱️ ~35s generation</span>
                      <span>📍 Area insights</span>
                    </div>
                    <button disabled={generating} className="generate-btn">
                      {generating ? '🔄 Generating...' : '🚀 Generate'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Existing Reports */}
          <div className="reports-section">
            <div className="section-header">
              <h2>📂 Generated Reports ({reports.length})</h2>
              <span className="subtitle">Previously created safety analysis reports</span>
            </div>

            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading safety reports...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📊</div>
                <h3>No Reports Generated Yet</h3>
                <p>Start by generating your first safety report using the generator above.</p>
                <button 
                  className="primary-btn"
                  onClick={() => setShowGenerator(true)}
                >
                  Generate First Report
                </button>
              </div>
            ) : (
              <div className="reports-list">
                {reports.map((report) => (
                  <div key={report._id} className="report-card">
                    <div className="report-header">
                      <div className="report-type">
                        {getReportTypeIcon(report.type)}
                        <span className="type-name">{report.type}</span>
                      </div>
                      {getStatusBadge(report.status)}
                    </div>
                    
                    <div className="report-content">
                      <h3>{report.title}</h3>
                      <p className="report-period">{report.period?.display}</p>
                      
                      <div className="report-meta">
                        <span className="meta-item">
                          👤 {report.generatedBy?.firstName} {report.generatedBy?.lastName}
                        </span>
                        <span className="meta-item">
                          📅 {formatDate(report.generatedAt)}
                        </span>
                        {report.fileSize && (
                          <span className="meta-item">
                            💾 {formatFileSize(report.fileSize)}
                          </span>
                        )}
                      </div>

                      {report.filters && (
                        <div className="report-filters">
                          <span className="filter-tag">
                            ⏰ {report.filters.timeRange}
                          </span>
                          {report.filters.district !== 'all' && (
                            <span className="filter-tag">
                              📍 {report.filters.district}
                            </span>
                          )}
                          {report.filters.alertType !== 'all' && (
                            <span className="filter-tag">
                              🚨 {report.filters.alertType}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="report-actions">
                      <button 
                        className="action-btn download-btn"
                        onClick={() => downloadReport(report._id)}
                        disabled={report.status !== 'completed'}
                      >
                        📥 Download ({report.downloadCount || 0})
                      </button>
                      <button className="action-btn view-btn" disabled={report.status !== 'completed'}>
                        👁️ Preview
                      </button>
                      <button className="action-btn share-btn" disabled={report.status !== 'completed'}>
                        ↗️ Share
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SafetyReports;