import React, { useState, useEffect } from 'react';
import './DistrictRevenue.css';

const DistrictRevenue = () => {
  const [revenueData, setRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: '',
    district: '',
    collectionType: ''
  });
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    averageRevenue: 0,
    districtCount: 0,
    topDistrict: ''
  });

  const API_BASE_URL = 'http://localhost:3000';

  // Available years (current year and previous 2 years)
  const years = [
    new Date().getFullYear(),
    new Date().getFullYear() - 1,
    new Date().getFullYear() - 2
  ];

  const months = [
    { value: '', label: 'All Months' },
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  const collectionTypes = [
    { value: '', label: 'All Types' },
    { value: 'compost', label: 'Compost' },
    { value: 'special', label: 'Special Request' },
    { value: 'complaint', label: 'Complaint' }
  ];

  // Fetch revenue data
  const fetchRevenueData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = new URLSearchParams();
      if (filters.year) queryParams.append('year', filters.year);
      if (filters.month) queryParams.append('month', filters.month);
      if (filters.district) queryParams.append('district', filters.district);
      if (filters.collectionType) queryParams.append('collectionType', filters.collectionType);

      console.log('📊 Fetching revenue data with params:', queryParams.toString());
      
      const response = await fetch(`${API_BASE_URL}/api/district-revenue?${queryParams}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Received revenue data:', data);
      
      if (data.success) {
        setRevenueData(data.revenueData || []);
        setSummary(data.summary || {});
      } else {
        throw new Error(data.error || 'Failed to fetch revenue data');
      }
      
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching revenue data:', err);
    } finally {
      setLoading(false);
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
    fetchRevenueData();
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      year: new Date().getFullYear(),
      month: '',
      district: '',
      collectionType: ''
    });
  };

  // Export to PDF
  const exportToPDF = () => {
    try {
      const htmlContent = generatePDFContent(revenueData, summary, filters);
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `district-revenue-report-${new Date().toISOString().split('T')[0]}.html`;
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

  // Export to Excel
  const exportToExcel = () => {
    try {
      const csvContent = generateExcelContent(revenueData, summary, filters);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `district-revenue-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error generating Excel: ' + err.message);
      console.error('Export Excel error:', err);
    }
  };

  // Generate PDF content
  const generatePDFContent = (revenueData, summary, filters) => {
    const currentDate = new Date().toLocaleDateString();
    const currentTime = new Date().toLocaleTimeString();
    const monthName = filters.month ? months.find(m => m.value === filters.month)?.label : 'All Months';

    return `<!DOCTYPE html>
<html>
<head>
  <title>District Revenue Report</title>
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
      color: #28a745; 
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
      background-color: #28a745; 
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
    .revenue-positive { color: #28a745; font-weight: bold; }
    @media print {
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>DISTRICT REVENUE REPORT</h1>
    <p>Generated on: ${currentDate} at ${currentTime}</p>
  </div>

  <div class="filters">
    <h3>Applied Filters</h3>
    <p><strong>Year:</strong> ${filters.year}</p>
    <p><strong>Month:</strong> ${monthName}</p>
    <p><strong>District:</strong> ${filters.district || 'All Districts'}</p>
    <p><strong>Collection Type:</strong> ${filters.collectionType ? collectionTypes.find(t => t.value === filters.collectionType)?.label : 'All Types'}</p>
  </div>

  <div class="stats">
    <div class="stat-card">
      <div class="stat-value">Rs. ${(summary.totalRevenue || 0).toLocaleString()}</div>
      <div>Total Revenue</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">Rs. ${(summary.averageRevenue || 0).toLocaleString()}</div>
      <div>Average per District</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${summary.districtCount || 0}</div>
      <div>Districts</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${summary.topDistrict || 'N/A'}</div>
      <div>Top District</div>
    </div>
  </div>

  <h3>District Revenue Breakdown (${revenueData.length} districts)</h3>
  <table>
    <thead>
      <tr>
        <th>District</th>
        <th>Total Revenue</th>
        <th>Compost Revenue</th>
        <th>Special Revenue</th>
        <th>Collections Count</th>
        <th>Avg. per Collection</th>
        <th>Revenue Share</th>
      </tr>
    </thead>
    <tbody>
      ${revenueData.map(district => `
        <tr>
          <td>${district.district}</td>
          <td class="revenue-positive">Rs. ${(district.totalRevenue || 0).toLocaleString()}</td>
          <td>Rs. ${(district.compostRevenue || 0).toLocaleString()}</td>
          <td>Rs. ${(district.specialRevenue || 0).toLocaleString()}</td>
          <td>${district.collectionsCount || 0}</td>
          <td>Rs. ${(district.averagePerCollection || 0).toLocaleString()}</td>
          <td>${(district.revenueShare || 0).toFixed(1)}%</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    <p><strong>Report generated by Waste Management System</strong></p>
    <p>Total districts: ${revenueData.length} | Total revenue: Rs. ${(summary.totalRevenue || 0).toLocaleString()}</p>
  </div>
</body>
</html>`;
  };

  // Generate Excel content
  const generateExcelContent = (revenueData, summary, filters) => {
    const monthName = filters.month ? months.find(m => m.value === filters.month)?.label : 'All Months';

    let csvContent = 'DISTRICT REVENUE REPORT\n\n';
    csvContent += `Generated on,${new Date().toLocaleDateString()}\n`;
    csvContent += `Period,${filters.year} - ${monthName}\n`;
    csvContent += `District Filter,${filters.district || 'All Districts'}\n`;
    csvContent += `Collection Type,${filters.collectionType ? collectionTypes.find(t => t.value === filters.collectionType)?.label : 'All Types'}\n\n`;

    // Summary section
    csvContent += 'SUMMARY STATISTICS\n';
    csvContent += 'Metric,Value\n';
    csvContent += `Total Revenue,Rs. ${(summary.totalRevenue || 0).toLocaleString()}\n`;
    csvContent += `Average Revenue per District,Rs. ${(summary.averageRevenue || 0).toLocaleString()}\n`;
    csvContent += `Number of Districts,${summary.districtCount || 0}\n`;
    csvContent += `Top Performing District,${summary.topDistrict || 'N/A'}\n\n`;

    // Detailed data section
    csvContent += 'DISTRICT REVENUE BREAKDOWN\n';
    const headers = [
      'District',
      'Total Revenue',
      'Compost Revenue',
      'Special Request Revenue',
      'Total Collections',
      'Average per Collection',
      'Revenue Share (%)'
    ];
    csvContent += headers.join(',') + '\n';

    revenueData.forEach(district => {
      const row = [
        `"${district.district}"`,
        district.totalRevenue || 0,
        district.compostRevenue || 0,
        district.specialRevenue || 0,
        district.collectionsCount || 0,
        district.averagePerCollection || 0,
        (district.revenueShare || 0).toFixed(2)
      ];
      csvContent += row.join(',') + '\n';
    });

    return csvContent;
  };

  // Initial load
  useEffect(() => {
    fetchRevenueData();
  }, []);

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount || amount === 0) return 'Rs. 0';
    return `Rs. ${parseFloat(amount).toLocaleString()}`;
  };

  // Get percentage
  const getPercentage = (value, total) => {
    if (!total || total === 0) return '0%';
    return `${((value / total) * 100).toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>District Revenue Report</h1>
          <p>Revenue analysis by district</p>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading revenue data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>District Revenue Report</h1>
          <p>Revenue analysis by district</p>
        </div>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3 className="error-title">Error Loading Revenue Data</h3>
          <p className="error-message">{error}</p>
          <div className="error-actions">
            <button onClick={fetchRevenueData} className="retry-button">
              Try Again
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
            <h1>District Revenue Report</h1>
            <p>Revenue analysis and breakdown by district</p>
          </div>
          <div className="header-actions">
            <div className="export-buttons">
              <button onClick={exportToPDF} className="export-btn pdf-btn" title="Export PDF">
                📄 PDF
              </button>
              <button onClick={exportToExcel} className="export-btn excel-btn" title="Export Excel">
                📊 Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="stats-container">
        <div className="stats-grid">
          <div className="stat-card revenue-total">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>Total Revenue</h3>
              <p className="stat-amount">{formatCurrency(summary.totalRevenue)}</p>
              <div className="stat-subtitle">Across all districts</div>
            </div>
          </div>
          
          <div className="stat-card revenue-average">
            <div className="stat-icon">📊</div>
            <div className="stat-content">
              <h3>Average per District</h3>
              <p className="stat-amount">{formatCurrency(summary.averageRevenue)}</p>
              <div className="stat-subtitle">Mean revenue per district</div>
            </div>
          </div>
          
          <div className="stat-card district-count">
            <div className="stat-icon">🏙️</div>
            <div className="stat-content">
              <h3>Districts Covered</h3>
              <p className="stat-count">{summary.districtCount || 0}</p>
              <div className="stat-subtitle">Active districts</div>
            </div>
          </div>
          
          <div className="stat-card top-district">
            <div className="stat-icon">🏆</div>
            <div className="stat-content">
              <h3>Top District</h3>
              <p className="stat-district">{summary.topDistrict || 'N/A'}</p>
              <div className="stat-subtitle">Highest revenue</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-container">
        <h3>Filters</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>Year</label>
            <select
              value={filters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
              className="filter-select"
            >
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label>Month</label>
            <select
              value={filters.month}
              onChange={(e) => handleFilterChange('month', e.target.value)}
              className="filter-select"
            >
              {months.map(month => (
                <option key={month.value} value={month.value}>{month.label}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label>District</label>
            <input
              type="text"
              value={filters.district}
              onChange={(e) => handleFilterChange('district', e.target.value)}
              className="filter-input"
              placeholder="Enter district name..."
            />
          </div>
          
          <div className="filter-group">
            <label>Collection Type</label>
            <select
              value={filters.collectionType}
              onChange={(e) => handleFilterChange('collectionType', e.target.value)}
              className="filter-select"
            >
              {collectionTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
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

      {/* Revenue Table */}
      <div className="table-container">
        <div className="table-header">
          <h4>District Revenue Breakdown ({revenueData.length} districts)</h4>
          <div className="table-actions">
            <button onClick={fetchRevenueData} className="refresh-btn" title="Refresh Data">
              🔄 Refresh
            </button>
          </div>
        </div>
        
        <table className="revenue-table">
          <thead>
            <tr>
              <th>District</th>
              <th>Total Revenue</th>
              <th>Compost Revenue</th>
              <th>Special Revenue</th>
              <th>Collections Count</th>
              <th>Avg. per Collection</th>
              <th>Revenue Share</th>
            </tr>
          </thead>
          <tbody>
            {revenueData.length === 0 ? (
              <tr>
                <td colSpan="7" className="no-data">
                  <div className="empty-state">
                    <div className="empty-icon">💰</div>
                    <h3>No Revenue Data Found</h3>
                    <p>No revenue records match your current filters.</p>
                    <button onClick={handleResetFilters} className="clear-filters-btn">
                      Clear All Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              revenueData.map((district, index) => (
                <tr key={district.district} className="revenue-row">
                  <td className="district-name">
                    <div className="district-rank">#{index + 1}</div>
                    <div className="district-text">{district.district}</div>
                  </td>
                  <td className="revenue-total">
                    <div className="revenue-amount">{formatCurrency(district.totalRevenue)}</div>
                  </td>
                  <td className="revenue-compost">
                    {formatCurrency(district.compostRevenue)}
                  </td>
                  <td className="revenue-special">
                    {formatCurrency(district.specialRevenue)}
                  </td>
                  <td className="collections-count">
                    <div className="count-badge">{district.collectionsCount || 0}</div>
                  </td>
                  <td className="revenue-average">
                    {formatCurrency(district.averagePerCollection)}
                  </td>
                  <td className="revenue-share">
                    <div className="share-bar">
                      <div 
                        className="share-fill" 
                        style={{ width: `${district.revenueShare || 0}%` }}
                      ></div>
                    </div>
                    <div className="share-percentage">
                      {getPercentage(district.totalRevenue, summary.totalRevenue)}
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
          <p>Total Districts: <strong>{revenueData.length}</strong></p>
          <p>Total Revenue: <strong>{formatCurrency(summary.totalRevenue)}</strong></p>
          <p>Period: <strong>{filters.year} - {filters.month ? months.find(m => m.value === filters.month)?.label : 'All Months'}</strong></p>
        </div>
        <div className="info-right">
          <p className="last-updated">Last updated: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  );
};

export default DistrictRevenue;