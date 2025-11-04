import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import './GarbageComparison.css';

const GarbageComparison = () => {
  const [comparisonData, setComparisonData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    comparisonType: 'district',
    metric1: 'totalCollections',
    metric2: 'totalRevenue',
    districts: [],
    months: []
  });

  const API_BASE_URL = 'http://localhost:3000';

  // Available years
  const years = [
    new Date().getFullYear(),
    new Date().getFullYear() - 1,
    new Date().getFullYear() - 2
  ];

  const comparisonTypes = [
    { value: 'district', label: 'District Comparison' },
    { value: 'monthly', label: 'Monthly Trend' },
    { value: 'type', label: 'Collection Type' },
    { value: 'efficiency', label: 'Efficiency Analysis' }
  ];

  const metrics = [
    { value: 'totalCollections', label: 'Total Collections', color: '#8884d8' },
    { value: 'totalRevenue', label: 'Total Revenue', color: '#82ca9d' },
    { value: 'totalWeight', label: 'Total Weight', color: '#ffc658' },
    { value: 'avgEfficiency', label: 'Average Efficiency', color: '#ff8042' },
    { value: 'completionRate', label: 'Completion Rate', color: '#0088fe' },
    { value: 'revenuePerKg', label: 'Revenue per KG', color: '#00c49f' }
  ];

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FF6B6B', '#4ECDC4'];

  // Fetch comparison data
  const fetchComparisonData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = new URLSearchParams();
      if (filters.year) queryParams.append('year', filters.year);
      if (filters.comparisonType) queryParams.append('comparisonType', filters.comparisonType);
      if (filters.metric1) queryParams.append('metric1', filters.metric1);
      if (filters.metric2) queryParams.append('metric2', filters.metric2);

      console.log('📊 Fetching comparison data with params:', queryParams.toString());
      
      const response = await fetch(`${API_BASE_URL}/api/garbage-comparison?${queryParams}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Received comparison data:', data);
      
      if (data.success) {
        setComparisonData(data.comparisonData || {});
      } else {
        throw new Error(data.error || 'Failed to fetch comparison data');
      }
      
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching comparison data:', err);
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
    fetchComparisonData();
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({
      year: new Date().getFullYear(),
      comparisonType: 'district',
      metric1: 'totalCollections',
      metric2: 'totalRevenue',
      districts: [],
      months: []
    });
  };

  // Format tooltip values
  const formatTooltip = (value, name) => {
    switch (name) {
      case 'totalRevenue':
        return [`Rs. ${value?.toLocaleString() || 0}`, 'Revenue'];
      case 'totalWeight':
        return [`${value || 0} KG`, 'Weight'];
      case 'avgEfficiency':
      case 'completionRate':
        return [`${value || 0}%`, name === 'avgEfficiency' ? 'Efficiency' : 'Completion'];
      case 'revenuePerKg':
        return [`Rs. ${value?.toFixed(2) || 0}`, 'Revenue/KG'];
      default:
        return [value?.toLocaleString() || 0, name === 'totalCollections' ? 'Collections' : name];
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

  // Get metric label
  const getMetricLabel = (metricValue) => {
    return metrics.find(m => m.value === metricValue)?.label || metricValue;
  };

  // Get metric color
  const getMetricColor = (metricValue) => {
    return metrics.find(m => m.value === metricValue)?.color || '#8884d8';
  };

  // Initial load
  useEffect(() => {
    fetchComparisonData();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Garbage Comparison Report</h1>
          <p>Compare garbage collection data across different metrics</p>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading comparison data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Garbage Comparison Report</h1>
          <p>Compare garbage collection data across different metrics</p>
        </div>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3 className="error-title">Error Loading Comparison Data</h3>
          <p className="error-message">{error}</p>
          <div className="error-actions">
            <button onClick={fetchComparisonData} className="retry-button">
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
            <h1>Garbage Comparison Report</h1>
            <p>Compare garbage collection data across districts, months, and metrics</p>
          </div>
          <div className="header-actions">
            <div className="export-buttons">
              <button className="export-btn pdf-btn">📄 PDF</button>
              <button className="export-btn excel-btn">📊 Excel</button>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="filters-container">
        <h3>Comparison Filters</h3>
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
            <label>Comparison Type</label>
            <select
              value={filters.comparisonType}
              onChange={(e) => handleFilterChange('comparisonType', e.target.value)}
              className="filter-select"
            >
              {comparisonTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label>Primary Metric</label>
            <select
              value={filters.metric1}
              onChange={(e) => handleFilterChange('metric1', e.target.value)}
              className="filter-select"
            >
              {metrics.map(metric => (
                <option key={metric.value} value={metric.value}>{metric.label}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label>Secondary Metric</label>
            <select
              value={filters.metric2}
              onChange={(e) => handleFilterChange('metric2', e.target.value)}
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

      {/* Key Comparison Metrics */}
      <div className="metrics-overview">
        <h3>Comparison Overview - {filters.year}</h3>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon">📊</div>
            <div className="metric-content">
              <h4>Total Compared</h4>
              <p className="metric-value">{comparisonData.summary?.totalCompared || 0}</p>
              <div className="metric-subtitle">{filters.comparisonType === 'district' ? 'Districts' : 'Data Points'}</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">⚡</div>
            <div className="metric-content">
              <h4>Performance Range</h4>
              <p className="metric-value">{comparisonData.summary?.performanceRange || '0%'}</p>
              <div className="metric-subtitle">Best vs Worst</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">📈</div>
            <div className="metric-content">
              <h4>Top Performer</h4>
              <p className="metric-value">{comparisonData.summary?.topPerformer || 'N/A'}</p>
              <div className="metric-subtitle">By {getMetricLabel(filters.metric1)}</div>
            </div>
          </div>
          
          <div className="metric-card">
            <div className="metric-icon">📉</div>
            <div className="metric-content">
              <h4>Growth Trend</h4>
              <p className="metric-value">+{comparisonData.summary?.growthTrend || 0}%</p>
              <div className="metric-subtitle">Year over Year</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Comparison Charts */}
      <div className="comparison-charts">
        
        {/* Dual Metric Comparison */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h4>Dual Metric Comparison</h4>
            <p>{getMetricLabel(filters.metric1)} vs {getMetricLabel(filters.metric2)}</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart
                data={comparisonData.dualMetricComparison || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  yAxisId="left"
                  dataKey={filters.metric1} 
                  name={getMetricLabel(filters.metric1)}
                  fill={getMetricColor(filters.metric1)}
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  yAxisId="right"
                  dataKey={filters.metric2} 
                  name={getMetricLabel(filters.metric2)}
                  fill={getMetricColor(filters.metric2)}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Side-by-side Charts */}
        <div className="charts-grid">
          
          {/* Metric 1 Breakdown */}
          <div className="chart-card">
            <div className="chart-header">
              <h4>{getMetricLabel(filters.metric1)} Distribution</h4>
              <p>By {filters.comparisonType}</p>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={comparisonData.metric1Breakdown || []}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar 
                    dataKey="value" 
                    name={getMetricLabel(filters.metric1)}
                    fill={getMetricColor(filters.metric1)}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Metric 2 Breakdown */}
          <div className="chart-card">
            <div className="chart-header">
              <h4>{getMetricLabel(filters.metric2)} Distribution</h4>
              <p>By {filters.comparisonType}</p>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={comparisonData.metric2Breakdown || []}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar 
                    dataKey="value" 
                    name={getMetricLabel(filters.metric2)}
                    fill={getMetricColor(filters.metric2)}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Trend Comparison */}
        <div className="chart-card full-width">
          <div className="chart-header">
            <h4>Trend Comparison</h4>
            <p>{getMetricLabel(filters.metric1)} vs {getMetricLabel(filters.metric2)} over time</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={350}>
              <LineChart
                data={comparisonData.trendComparison || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey={filters.metric1}
                  name={getMetricLabel(filters.metric1)}
                  stroke={getMetricColor(filters.metric1)}
                  strokeWidth={3}
                  dot={{ fill: getMetricColor(filters.metric1), strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey={filters.metric2}
                  name={getMetricLabel(filters.metric2)}
                  stroke={getMetricColor(filters.metric2)}
                  strokeWidth={3}
                  dot={{ fill: getMetricColor(filters.metric2), strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart for Multi-dimensional Comparison */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Multi-dimensional Analysis</h4>
            <p>Performance across key metrics</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart
                data={comparisonData.radarComparison || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" />
                <PolarRadiusAxis />
                <Tooltip />
                <Legend />
                <Radar
                  name="Top Performer"
                  dataKey="A"
                  stroke={COLORS[0]}
                  fill={COLORS[0]}
                  fillOpacity={0.6}
                />
                <Radar
                  name="Average"
                  dataKey="B"
                  stroke={COLORS[1]}
                  fill={COLORS[1]}
                  fillOpacity={0.6}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Efficiency vs Revenue Scatter */}
        <div className="chart-card">
          <div className="chart-header">
            <h4>Efficiency vs Revenue</h4>
            <p>Correlation analysis</p>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={comparisonData.correlationAnalysis || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  yAxisId="left"
                  dataKey="efficiency" 
                  name="Efficiency (%)"
                  fill="#ff8042"
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  yAxisId="right"
                  dataKey="revenue" 
                  name="Revenue"
                  fill="#8884d8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Comparison Table */}
      <div className="comparison-table-container">
        <div className="table-header">
          <h4>Detailed Comparison Data</h4>
          <p>Raw data for {filters.comparisonType} comparison</p>
        </div>
        <table className="comparison-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>{getMetricLabel(filters.metric1)}</th>
              <th>{getMetricLabel(filters.metric2)}</th>
              <th>Efficiency</th>
              <th>Growth</th>
              <th>Rank</th>
            </tr>
          </thead>
          <tbody>
            {comparisonData.detailedComparison?.map((item, index) => (
              <tr key={item.id || index}>
                <td className="name-cell">{item.name}</td>
                <td className="metric1-cell">
                  {filters.metric1.includes('Revenue') ? `Rs. ${(item[filters.metric1] || 0).toLocaleString()}` : 
                   filters.metric1.includes('Weight') ? `${item[filters.metric1] || 0} KG` : 
                   filters.metric1.includes('Efficiency') || filters.metric1.includes('Rate') ? `${item[filters.metric1] || 0}%` : 
                   (item[filters.metric1] || 0).toLocaleString()}
                </td>
                <td className="metric2-cell">
                  {filters.metric2.includes('Revenue') ? `Rs. ${(item[filters.metric2] || 0).toLocaleString()}` : 
                   filters.metric2.includes('Weight') ? `${item[filters.metric2] || 0} KG` : 
                   filters.metric2.includes('Efficiency') || filters.metric2.includes('Rate') ? `${item[filters.metric2] || 0}%` : 
                   (item[filters.metric2] || 0).toLocaleString()}
                </td>
                <td className="efficiency-cell">{item.efficiency || 0}%</td>
                <td className="growth-cell">
                  <span className={item.growth >= 0 ? 'growth-positive' : 'growth-negative'}>
                    {item.growth >= 0 ? '+' : ''}{item.growth || 0}%
                  </span>
                </td>
                <td className="rank-cell">#{index + 1}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Insights Section */}
      <div className="insights-section">
        <h3>Comparison Insights</h3>
        <div className="insights-grid">
          <div className="insight-card">
            <div className="insight-icon">💡</div>
            <div className="insight-content">
              <h4>Key Finding</h4>
              <p>{comparisonData.insights?.keyFinding || 'No significant insights available'}</p>
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-icon">📈</div>
            <div className="insight-content">
              <h4>Best Practice</h4>
              <p>{comparisonData.insights?.bestPractice || 'Analyze top performers for best practices'}</p>
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-icon">🎯</div>
            <div className="insight-content">
              <h4>Recommendation</h4>
              <p>{comparisonData.insights?.recommendation || 'Focus on improving efficiency metrics'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GarbageComparison;