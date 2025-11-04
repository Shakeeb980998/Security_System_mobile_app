import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import './PerformanceReport.css';

const PerformanceReport = () => {
  const [performanceData, setPerformanceData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    district: '',
    metric: 'revenue'
  });

  const API_BASE_URL = 'http://localhost:3000';

  // Available years
  const years = [
    new Date().getFullYear(),
    new Date().getFullYear() - 1,
    new Date().getFullYear() - 2
  ];

  const metrics = [
    { value: 'revenue', label: 'Revenue', color: '#8884d8' },
    { value: 'collections', label: 'Collections', color: '#82ca9d' },
    { value: 'weight', label: 'Weight (KG)', color: '#ffc658' },
    { value: 'efficiency', label: 'Efficiency', color: '#ff8042' }
  ];

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

  // Fetch performance data
  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = new URLSearchParams();
      if (filters.year) queryParams.append('year', filters.year);
      if (filters.district) queryParams.append('district', filters.district);

      console.log('📊 Fetching performance data with params:', queryParams.toString());
      
      const response = await fetch(`${API_BASE_URL}/api/performance-metrics?${queryParams}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Received performance data:', data);
      
      if (data.success) {
        setPerformanceData(data.performanceData || {});
      } else {
        throw new Error(data.error || 'Failed to fetch performance data');
      }
      
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching performance data:', err);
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
    fetchPerformanceData();
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      year: new Date().getFullYear(),
      district: '',
      metric: 'revenue'
    });
  };

  // Format tooltip values
  const formatTooltip = (value, name) => {
    switch (name) {
      case 'revenue':
        return [`Rs. ${value.toLocaleString()}`, 'Revenue'];
      case 'collections':
        return [value.toLocaleString(), 'Collections'];
      case 'weight':
        return [`${value} KG`, 'Weight'];
      case 'efficiency':
        return [`${value}%`, 'Efficiency'];
      default:
        return [value, name];
    }
  };

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{label}</p>
          {payload.map((entry, index) => {
            const [value, name] = formatTooltip(entry.value, entry.name);
            return (
              <p key={index} className="tooltip-item" style={{ color: entry.color }}>
                {name}: <strong>{value}</strong>
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };

  // Initial load
  useEffect(() => {
    fetchPerformanceData();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Performance Report</h1>
          <p>System performance and efficiency metrics</p>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading performance data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Performance Report</h1>
          <p>System performance and efficiency metrics</p>
        </div>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3 className="error-title">Error Loading Performance Data</h3>
          <p className="error-message">{error}</p>
          <div className="error-actions">
            <button onClick={fetchPerformanceData} className="retry-button">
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
            <h1>Performance Report</h1>
            <p>System performance and efficiency metrics with visual analytics</p>
          </div>
          <div className="header-actions">
            <div className="view-buttons">
              <button className="view-btn active">📊 Dashboard</button>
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
            <label>District</label>
            <input
              type="text"
              value={filters.district}
              onChange={(e) => handleFilterChange('district', e.target.value)}
              className="filter-input"
              placeholder="All Districts"
            />
          </div>
          
          <div className="filter-group">
            <label>Primary Metric</label>
            <select
              value={filters.metric}
              onChange={(e) => handleFilterChange('metric', e.target.value)}
              className="filter-select"
            >
              {metrics.map(metric => (
                <option key={metric.value} value={metric.value}>{metric.label}</option>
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

      {/* Key Metrics Overview */}
      <div className="metrics-overview">
        <h3>Performance Overview - {filters.year}</h3>
        <div className="metrics-grid">
          <div className="metric-card total-revenue">
            <div className="metric-icon">💰</div>
            <div className="metric-content">
              <h4>Total Revenue</h4>
              <p className="metric-value">Rs. {(performanceData.summary?.totalRevenue || 0).toLocaleString()}</p>
              <div className="metric-trend">
                <span className="trend-up">↑ 12%</span> from last year
              </div>
            </div>
          </div>
          
          <div className="metric-card total-collections">
            <div className="metric-icon">🗑️</div>
            <div className="metric-content">
              <h4>Total Collections</h4>
              <p className="metric-value">{(performanceData.summary?.totalCollections || 0).toLocaleString()}</p>
              <div className="metric-trend">
                <span className="trend-up">↑ 8%</span> from last year
              </div>
            </div>
          </div>
          
          <div className="metric-card avg-efficiency">
            <div className="metric-icon">⚡</div>
            <div className="metric-content">
              <h4>Avg. Efficiency</h4>
              <p className="metric-value">{performanceData.summary?.avgEfficiency || 0}%</p>
              <div className="metric-trend">
                <span className="trend-up">↑ 5%</span> from last year
              </div>
            </div>
          </div>
          
          <div className="metric-card active-districts">
            <div className="metric-icon">🏙️</div>
            <div className="metric-content">
              <h4>Active Districts</h4>
              <p className="metric-value">{performanceData.summary?.activeDistricts || 0}</p>
              <div className="metric-trend">
                <span className="trend-up">↑ 3</span> new districts
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        
        {/* District Performance - Bar Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>District Performance</h4>
            <p>Top districts by {metrics.find(m => m.value === filters.metric)?.label.toLowerCase()}</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={performanceData.districtPerformance?.slice(0, 8) || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="district" 
                  angle={-45}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey={filters.metric} 
                  name={metrics.find(m => m.value === filters.metric)?.label}
                  fill={metrics.find(m => m.value === filters.metric)?.color}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Trend - Line Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Monthly Trend</h4>
            <p>{filters.year} monthly performance</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={performanceData.monthlyTrend || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey={filters.metric}
                  name={metrics.find(m => m.value === filters.metric)?.label}
                  stroke={metrics.find(m => m.value === filters.metric)?.color}
                  strokeWidth={3}
                  dot={{ fill: metrics.find(m => m.value === filters.metric)?.color, strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: metrics.find(m => m.value === filters.metric)?.color, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Distribution - Pie Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Revenue Distribution</h4>
            <p>By district share</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={performanceData.revenueDistribution?.slice(0, 6) || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ district, percent }) => `${district}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="revenue"
                >
                  {performanceData.revenueDistribution?.slice(0, 6).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`Rs. ${value.toLocaleString()}`, 'Revenue']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Efficiency vs Collections - Area Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Efficiency vs Collections</h4>
            <p>District comparison</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart
                data={performanceData.districtPerformance?.slice(0, 6) || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="district" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="collections"
                  name="Collections"
                  stackId="1"
                  stroke="#82ca9d"
                  fill="#82ca9d"
                  fillOpacity={0.6}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="efficiency"
                  name="Efficiency (%)"
                  stackId="2"
                  stroke="#ff8042"
                  fill="#ff8042"
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Performance Heatmap */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h4>Monthly District Performance</h4>
            <p>Heatmap view - {filters.year}</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart
                data={performanceData.heatmapData || []}
                margin={{ top: 20, right: 30, left: 80, bottom: 60 }}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis type="category" dataKey="district" width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey="revenue" 
                  name="Revenue" 
                  fill="#8884d8"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Collection Types Distribution */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Collection Types</h4>
            <p>Distribution by type</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={performanceData.collectionTypes || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {performanceData.collectionTypes?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value.toLocaleString(), name]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Data Summary */}
      <div className="data-summary">
        <h3>Performance Insights</h3>
        <div className="insights-grid">
          <div className="insight-card">
            <div className="insight-icon">📈</div>
            <div className="insight-content">
              <h4>Top Performing District</h4>
              <p className="insight-value">{performanceData.summary?.topDistrict || 'N/A'}</p>
              <p className="insight-desc">Highest revenue and efficiency</p>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon">📅</div>
            <div className="insight-content">
              <h4>Best Performing Month</h4>
              <p className="insight-value">{performanceData.summary?.bestMonth || 'N/A'}</p>
              <p className="insight-desc">Peak performance period</p>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon">⚡</div>
            <div className="insight-content">
              <h4>Efficiency Leader</h4>
              <p className="insight-value">{performanceData.summary?.efficiencyLeader || 'N/A'}</p>
              <p className="insight-desc">Highest completion rate</p>
            </div>
          </div>
          
          <div className="insight-card">
            <div className="insight-icon">🔄</div>
            <div className="insight-content">
              <h4>Growth Rate</h4>
              <p className="insight-value">+{performanceData.summary?.growthRate || 0}%</p>
              <p className="insight-desc">Compared to previous year</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceReport;