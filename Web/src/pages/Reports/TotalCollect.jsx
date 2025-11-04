import React, { useState, useEffect } from 'react';
import './TotalCollect.css';

const TotalCollect = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    district: '',
    garbageType: '',
    status: ''
  });
  const [stats, setStats] = useState({
    totalCollections: 0,
    totalWeight: 0,
    averageWeight: 0,
    completedCollections: 0
  });

  const API_BASE_URL = 'http://localhost:3000';

  // Fetch reports data
  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = new URLSearchParams();
      
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (filters.district) queryParams.append('district', filters.district);
      if (filters.garbageType) queryParams.append('garbageType', filters.garbageType);
      if (filters.status) queryParams.append('status', filters.status);

      console.log('📊 Fetching reports with params:', queryParams.toString());
      
      const response = await fetch(`${API_BASE_URL}/api/collection-reports?${queryParams}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Received data:', data);
      
      if (data.success) {
        setReports(data.reports || []);
        setStats(data.stats || {});
      } else {
        throw new Error(data.error || 'Failed to fetch reports');
      }
      
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching reports:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics separately
  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/collection-stats`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStats(data.stats || {});
        }
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Apply filters
  const handleApplyFilters = () => {
    fetchReports();
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      district: '',
      garbageType: '',
      status: ''
    });
    // Don't fetch immediately, let user click apply
  };

  // Export to PDF - Frontend only
  const exportToPDF = () => {
    try {
      // Create HTML content for PDF
      const htmlContent = generatePDFContent(reports, stats, filters);
      
      // Create a blob and download
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `garbage-collection-report-${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('PDF (HTML) file downloaded! You can print it as PDF from your browser.');
    } catch (err) {
      alert('Error generating PDF: ' + err.message);
      console.error('Export PDF error:', err);
    }
  };

  // Export to Excel - Frontend only
  const exportToExcel = () => {
    try {
      // Generate CSV content
      const csvContent = generateExcelContent(reports, stats, filters);
      
      // Create a blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `garbage-collection-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error generating Excel: ' + err.message);
      console.error('Export Excel error:', err);
    }
  };

  // Export to CSV - Frontend only
  const exportToCSV = () => {
    try {
      // Generate CSV content
      const csvContent = generateCSVContent(reports, stats, filters);
      
      // Create a blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `garbage-collection-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error generating CSV: ' + err.message);
      console.error('Export CSV error:', err);
    }
  };

  // Generate PDF content (HTML format)
  const generatePDFContent = (reports, stats, filters) => {
    const currentDate = new Date().toLocaleDateString();
    const currentTime = new Date().toLocaleTimeString();

    return `<!DOCTYPE html>
<html>
<head>
  <title>Garbage Collection Report</title>
  <meta charset="UTF-8">
  <style>
    body { 
      font-family: Arial, sans-serif; 
      margin: 20px; 
      line-height: 1.4;
    }
    .header { 
      text-align: center; 
      margin-bottom: 30px; 
      border-bottom: 2px solid #333;
      padding-bottom: 20px;
    }
    .header h1 { 
      color: #333; 
      margin-bottom: 5px; 
      font-size: 28px;
    }
    .filters { 
      background: #f8f9fa; 
      padding: 15px; 
      margin-bottom: 20px; 
      border-radius: 5px; 
    }
    .stats { 
      display: grid; 
      grid-template-columns: repeat(4, 1fr); 
      gap: 15px; 
      margin-bottom: 30px; 
    }
    .stat-card { 
      background: white; 
      padding: 15px; 
      border-radius: 5px; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.1); 
      text-align: center;
      border: 1px solid #ddd;
    }
    .stat-value { 
      font-size: 20px; 
      font-weight: bold; 
      color: #667eea; 
    }
    table { 
      width: 100%; 
      border-collapse: collapse; 
      margin-top: 20px; 
      font-size: 11px;
    }
    th, td { 
      border: 1px solid #ddd; 
      padding: 8px; 
      text-align: left; 
    }
    th { 
      background-color: #667eea; 
      color: white; 
      font-weight: bold;
    }
    tr:nth-child(even) { 
      background-color: #f8f9fa; 
    }
    .footer { 
      margin-top: 30px; 
      text-align: center; 
      color: #666; 
      font-size: 12px; 
      border-top: 1px solid #ddd;
      padding-top: 20px;
    }
    @media print {
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>GARBAGE COLLECTION REPORT</h1>
    <p>Generated on: ${currentDate} at ${currentTime}</p>
  </div>

  <div class="filters">
    <h3>Applied Filters</h3>
    ${filters.startDate || filters.endDate || filters.district || filters.garbageType || filters.status ? 
      `<p><strong>Date Range:</strong> ${filters.startDate || 'Any'} to ${filters.endDate || 'Any'}</p>
       <p><strong>District:</strong> ${filters.district || 'Any'}</p>
       <p><strong>Garbage Type:</strong> ${filters.garbageType || 'Any'}</p>
       <p><strong>Status:</strong> ${filters.status || 'Any'}</p>` : 
      '<p><strong>No filters applied - showing all records</strong></p>'
    }
  </div>

  <div class="stats">
    <div class="stat-card">
      <div class="stat-value">${stats.totalCollections || 0}</div>
      <div>Total Collections</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${stats.totalWeight || 0} KG</div>
      <div>Total Weight</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${stats.averageWeight ? stats.averageWeight.toFixed(1) : 0} KG</div>
      <div>Average Weight</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${stats.completedCollections || 0}</div>
      <div>Completed</div>
    </div>
  </div>

  <h3>Collection Details (${reports.length} records)</h3>
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>User</th>
        <th>Type</th>
        <th>Weight</th>
        <th>Payment</th>
        <th>District</th>
        <th>Date</th>
        <th>Status</th>
        <th>Driver</th>
      </tr>
    </thead>
    <tbody>
      ${reports.map(report => `
        <tr>
          <td>${report.collectionId || 'N/A'}</td>
          <td>${report.userName || 'Unknown'}</td>
          <td>${report.collectionType || 'Unknown'}</td>
          <td>${report.weight || 0} KG</td>
          <td>${report.totalPayment > 0 ? 'Rs. ' + report.totalPayment : 'Free'}</td>
          <td>${report.district || 'Unknown'}</td>
          <td>${new Date(report.collectionDate || report.createdAt).toLocaleDateString()}</td>
          <td>${report.status || 'Unknown'}</td>
          <td>${report.driverName || 'Not Assigned'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    <p><strong>Report generated by Waste Management System</strong></p>
    <p>Total records: ${reports.length} | Total weight: ${stats.totalWeight || 0} KG</p>
  </div>
</body>
</html>`;
  };

  // Generate Excel content (CSV format)
  const generateExcelContent = (reports, stats, filters) => {
    let csvContent = '';

    // Header section
    csvContent += 'GARBAGE COLLECTION REPORT\n\n';
    csvContent += `Generated on,${new Date().toLocaleDateString()}\n`;
    csvContent += `Total records,${reports.length}\n\n`;

    // Filters section
    csvContent += 'APPLIED FILTERS\n';
    csvContent += 'Filter Type,Value\n';
    if (filters.startDate) csvContent += `Start Date,${filters.startDate}\n`;
    if (filters.endDate) csvContent += `End Date,${filters.endDate}\n`;
    if (filters.district) csvContent += `District,${filters.district}\n`;
    if (filters.garbageType) csvContent += `Garbage Type,${filters.garbageType}\n`;
    if (filters.status) csvContent += `Status,${filters.status}\n`;
    csvContent += '\n';

    // Statistics section
    csvContent += 'SUMMARY STATISTICS\n';
    csvContent += 'Metric,Value\n';
    csvContent += `Total Collections,${stats.totalCollections || 0}\n`;
    csvContent += `Total Weight (KG),${stats.totalWeight || 0}\n`;
    csvContent += `Average Weight (KG),${stats.averageWeight ? stats.averageWeight.toFixed(2) : 0}\n`;
    csvContent += `Completed Collections,${stats.completedCollections || 0}\n`;
    csvContent += `Completion Rate,${stats.totalCollections > 0 ? ((stats.completedCollections / stats.totalCollections) * 100).toFixed(1) : 0}%\n`;
    if (stats.totalRevenue > 0) {
      csvContent += `Total Revenue,Rs. ${stats.totalRevenue.toLocaleString()}\n`;
    }
    csvContent += '\n';

    // Detailed data section
    csvContent += 'DETAILED COLLECTION DATA\n';
    const headers = [
      'Collection ID', 
      'User Name', 
      'User Phone', 
      'Collection Type', 
      'Garbage Type',
      'Weight (KG)', 
      'Total Payment', 
      'District', 
      'Address',
      'Collection Date', 
      'Status', 
      'Payment Status', 
      'Driver Name',
      'Points Earned',
      'Grade',
      'Created Date'
    ];
    csvContent += headers.join(',') + '\n';

    // Data rows
    reports.forEach(report => {
      const row = [
        `"${report.collectionId || ''}"`,
        `"${(report.userName || '').replace(/"/g, '""')}"`,
        `"${report.userPhone || ''}"`,
        `"${report.collectionType || ''}"`,
        `"${report.garbageType || report.collectionType || ''}"`,
        report.weight || 0,
        report.totalPayment || 0,
        `"${report.district || ''}"`,
        `"${(report.address || '').replace(/"/g, '""')}"`,
        `"${new Date(report.collectionDate || report.createdAt).toLocaleDateString()}"`,
        `"${report.status || ''}"`,
        `"${report.paymentStatus || ''}"`,
        `"${report.driverName || ''}"`,
        report.pointsEarned || 0,
        `"${report.grade || 'N/A'}"`,
        `"${new Date(report.createdAt).toLocaleDateString()}"`
      ];
      csvContent += row.join(',') + '\n';
    });

    return csvContent;
  };

  // Generate CSV content (simplified format)
  const generateCSVContent = (reports, stats, filters) => {
    const headers = [
      'Collection ID', 
      'User Name', 
      'Collection Type', 
      'Weight (KG)', 
      'Total Payment', 
      'District', 
      'Collection Date', 
      'Status', 
      'Driver Name'
    ];

    let csvContent = headers.join(',') + '\n';

    reports.forEach(report => {
      const row = [
        `"${report.collectionId || ''}"`,
        `"${(report.userName || '').replace(/"/g, '""')}"`,
        `"${report.collectionType || ''}"`,
        report.weight || 0,
        report.totalPayment || 0,
        `"${report.district || ''}"`,
        `"${new Date(report.collectionDate || report.createdAt).toLocaleDateString()}"`,
        `"${report.status || ''}"`,
        `"${report.driverName || ''}"`
      ];
      csvContent += row.join(',') + '\n';
    });

    return csvContent;
  };

  // Initial load
  useEffect(() => {
    fetchReports();
    fetchStats();
  }, []);

  // Format weight
  const formatWeight = (weight) => {
    if (!weight || weight === 0) return '0 KG';
    return `${parseFloat(weight).toLocaleString()} KG`;
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Format payment amount
  const formatPayment = (amount) => {
    if (!amount || amount === 0) return 'Free';
    return `Rs. ${parseFloat(amount).toLocaleString()}`;
  };

  // Get status badge with proper mapping
  const getStatusBadge = (status) => {
    const statusMapping = {
      'completed': { class: 'status-completed', text: 'Completed' },
      'pending': { class: 'status-pending', text: 'Pending' },
      'in-progress': { class: 'status-progress', text: 'In Progress' },
      'approved': { class: 'status-completed', text: 'Approved' },
      'rejected': { class: 'status-cancelled', text: 'Rejected' },
      'not-picked': { class: 'status-pending', text: 'Not Picked' },
      'assigned': { class: 'status-progress', text: 'Assigned' },
      'paid': { class: 'status-completed', text: 'Paid' },
      'notpaid': { class: 'status-pending', text: 'Not Paid' }
    };

    const config = statusMapping[status] || { class: 'status-pending', text: status || 'Unknown' };
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  // Get type badge
  const getTypeBadge = (type) => {
    const typeConfig = {
      'compost': { class: 'type-compost', text: 'Compost' },
      'special': { class: 'type-special', text: 'Special' },
      'complaint': { class: 'type-complaint', text: 'Complaint' }
    };
    
    const config = typeConfig[type] || { class: 'type-unknown', text: type || 'Unknown' };
    return <span className={`type-badge ${config.class}`}>{config.text}</span>;
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Total Collect Report</h1>
          <p>View total waste collection statistics</p>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading collection reports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Total Collect Report</h1>
          <p>View total waste collection statistics</p>
        </div>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3 className="error-title">Error Loading Reports</h3>
          <p className="error-message">{error}</p>
          <div className="error-actions">
            <button onClick={fetchReports} className="retry-button">
              Try Again
            </button>
            <button onClick={() => setError(null)} className="back-button">
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="header-content">
          <div>
            <h1>Total Collect Report</h1>
            <p>View total waste collection statistics and analytics</p>
          </div>
          <div className="header-actions">
            <div className="export-buttons">
              <button onClick={exportToPDF} className="export-btn pdf-btn" title="Export PDF (HTML)">
                📄 PDF
              </button>
              <button onClick={exportToExcel} className="export-btn excel-btn" title="Export Excel (CSV)">
                📊 Excel
              </button>
              <button onClick={exportToCSV} className="export-btn csv-btn" title="Export CSV">
                📝 CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="stats-container">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon total">🗑️</div>
            <div className="stat-content">
              <h3>Total Collections</h3>
              <p className="stat-count">{stats.totalCollections?.toLocaleString() || 0}</p>
              <div className="stat-subtitle">All time collections</div>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon weight">⚖️</div>
            <div className="stat-content">
              <h3>Total Weight</h3>
              <p className="stat-amount">{formatWeight(stats.totalWeight)}</p>
              <div className="stat-subtitle">Total garbage collected</div>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon average">📊</div>
            <div className="stat-content">
              <h3>Average Weight</h3>
              <p className="stat-amount">{formatWeight(stats.averageWeight)}</p>
              <div className="stat-subtitle">Per collection</div>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="stat-icon completed">✅</div>
            <div className="stat-content">
              <h3>Completed</h3>
              <p className="stat-count">{stats.completedCollections?.toLocaleString() || 0}</p>
              <div className="stat-percentage">
                {stats.totalCollections > 0 ? 
                  Math.round((stats.completedCollections / stats.totalCollections) * 100) : 0
                }% completion rate
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-container">
        <h3>Filters</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="filter-input"
            />
          </div>
          
          <div className="filter-group">
            <label>End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="filter-input"
            />
          </div>
          
          <div className="filter-group">
            <label>District</label>
            <input
              type="text"
              value={filters.district}
              onChange={(e) => handleFilterChange('district', e.target.value)}
              className="filter-input"
              placeholder="Enter district..."
            />
          </div>
          
          <div className="filter-group">
            <label>Collection Type</label>
            <select
              value={filters.garbageType}
              onChange={(e) => handleFilterChange('garbageType', e.target.value)}
              className="filter-select"
            >
              <option value="">All Types</option>
              <option value="compost">Compost</option>
              <option value="special">Special Request</option>
              <option value="complaint">Complaint</option>
            </select>
          </div>
          
          <div className="filter-group">
            <label>Status</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="filter-select"
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>
        
        <div className="filter-actions">
          <button onClick={handleApplyFilters} className="apply-filters-btn">
            Apply Filters
          </button>
          <button onClick={handleResetFilters} className="reset-filters-btn">
            Reset Filters
          </button>
        </div>
      </div>

      {/* Reports Table */}
      <div className="table-container">
        <div className="table-header">
          <h4>Collection Reports ({reports.length} records)</h4>
          <div className="table-actions">
            <button onClick={fetchReports} className="refresh-btn" title="Refresh Data">
              🔄 Refresh
            </button>
          </div>
        </div>
        
        <table className="reports-table">
          <thead>
            <tr>
              <th>Collection ID</th>
              <th>User Information</th>
              <th>Type</th>
              <th>Weight</th>
              <th>Payment</th>
              <th>District</th>
              <th>Collection Date</th>
              <th>Status</th>
              <th>Driver</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan="9" className="no-data">
                  <div className="empty-state">
                    <div className="empty-icon">📊</div>
                    <h3>No Collection Reports Found</h3>
                    <p>No garbage collection records match your current filters.</p>
                    <button onClick={handleResetFilters} className="clear-filters-btn">
                      Clear All Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr key={report._id} className="report-row">
                  <td className="collection-id">
                    <div className="id-text">{report.collectionId}</div>
                    <div className="id-subtext">
                      {formatDate(report.createdAt)}
                    </div>
                  </td>
                  <td className="user-info">
                    <div className="user-name">
                      <strong>{report.userName || 'Unknown User'}</strong>
                    </div>
                    <div className="user-contact">
                      📞 {report.userPhone || 'N/A'}
                    </div>
                    <div className="user-address">
                      📍 {report.address || 'No address'}
                    </div>
                  </td>
                  <td>
                    {getTypeBadge(report.collectionType)}
                    {report.garbageType && (
                      <div className="garbage-subtype">
                        {report.garbageType}
                      </div>
                    )}
                  </td>
                  <td className="weight">
                    <div className="weight-value">
                      {formatWeight(report.weight)}
                    </div>
                    {report.pointsEarned > 0 && (
                      <div className="points-earned">
                        ⭐ {report.pointsEarned} points
                      </div>
                    )}
                  </td>
                  <td className="payment">
                    <div className="payment-amount">
                      {formatPayment(report.totalPayment)}
                    </div>
                    <div className="payment-status">
                      {report.paymentStatus && (
                        <span className={`payment-badge ${report.paymentStatus}`}>
                          {report.paymentStatus === 'paid' ? '✅ Paid' : '⏳ Pending'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="district">
                    {report.district || 'Unknown'}
                  </td>
                  <td className="collection-date">
                    {formatDate(report.collectionDate)}
                  </td>
                  <td>
                    {getStatusBadge(report.status)}
                    {report.grade && (
                      <div className="grade-badge">
                        Medal: {report.grade}
                      </div>
                    )}
                  </td>
                  <td className="driver-info">
                    <div className="driver-name">
                      {report.driverName || 'Not Assigned'}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="table-info">
        <div className="info-left">
          <p>Total Records: <strong>{reports.length}</strong></p>
          <p>Total Weight: <strong>{formatWeight(stats.totalWeight)}</strong></p>
          {stats.totalRevenue > 0 && (
            <p>Total Revenue: <strong>Rs. {stats.totalRevenue?.toLocaleString()}</strong></p>
          )}
        </div>
        <div className="info-right">
          <p className="last-updated">Last updated: {new Date().toLocaleTimeString()}</p>
          <p className="data-source">Data source: Compost + Special Requests + Complaints</p>
        </div>
      </div>
    </div>
  );
};

export default TotalCollect;