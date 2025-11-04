import React, { useState, useEffect } from 'react';
import './alert-details.css';

const AlertDetails = ({ user, onLogout }) => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [timeRange, setTimeRange] = useState('all');
  const [alertType, setAlertType] = useState('all');
  const [stats, setStats] = useState({
    totalAlerts: 0,
    activeAlerts: 0,
    cities: 0,
    avgResponseTime: '0m'
  });

  useEffect(() => {
    fetchAlerts();
    fetchAlertStats();
  }, [timeRange, alertType]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/panic-alerts?timeRange=${timeRange}&type=${alertType}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Ensure contactsNotified is properly handled
        const processedAlerts = data.alerts.map(alert => ({
          ...alert,
          // Convert contactsNotified array to just the count for display
          contactsNotifiedCount: Array.isArray(alert.contactsNotified) ? alert.contactsNotified.length : 0,
          // Keep the original array for modal display
          contactsNotifiedDetails: Array.isArray(alert.contactsNotified) ? alert.contactsNotified : []
        }));
        setAlerts(processedAlerts);
      } else {
        console.error('Failed to fetch alerts');
        // Fallback to mock data
        setAlerts(getMockAlerts());
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
      // Fallback to mock data
      setAlerts(getMockAlerts());
    } finally {
      setLoading(false);
    }
  };

  const fetchAlertStats = async () => {
    try {
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/alert-stats?timeRange=${timeRange}`, {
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
          totalAlerts: 247,
          activeAlerts: 12,
          cities: 45,
          avgResponseTime: '2.3m'
        });
      }
    } catch (error) {
      console.error('Error fetching alert stats:', error);
    }
  };

  const getMockAlerts = () => {
    return [
      {
        _id: '1',
        alertId: 'ALERT_001',
        userId: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          mobile: '+1234567890'
        },
        location: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: '123 Main St, New York, NY',
          city: 'New York',
          country: 'USA'
        },
        message: 'Emergency panic alert activated - immediate assistance required',
        status: 'active',
        contactsNotifiedCount: 3,
        contactsNotifiedDetails: [
          { _id: 'c1', name: 'Alice Smith', phone: '+1234567890' },
          { _id: 'c2', name: 'Bob Johnson', phone: '+1234567891' },
          { _id: 'c3', name: 'Carol Williams', phone: '+1234567892' }
        ],
        timestamp: new Date('2024-01-15T10:30:00'),
        resolvedAt: null
      },
      {
        _id: '2',
        alertId: 'ALERT_002',
        userId: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane@example.com',
          mobile: '+441234567890'
        },
        location: {
          latitude: 51.5074,
          longitude: -0.1278,
          address: '456 Oxford Street, London',
          city: 'London',
          country: 'UK'
        },
        message: 'Medical emergency - need immediate medical assistance',
        status: 'resolved',
        contactsNotifiedCount: 2,
        contactsNotifiedDetails: [
          { _id: 'c4', name: 'David Brown', phone: '+441234567890' },
          { _id: 'c5', name: 'Emma Davis', phone: '+441234567891' }
        ],
        timestamp: new Date('2024-01-14T15:45:00'),
        resolvedAt: new Date('2024-01-14T16:00:00')
      }
    ];
  };

  const handleViewDetails = (alert) => {
    setSelectedAlert(alert);
    setIsModalOpen(true);
  };

  const handleResolveAlert = async (alertId) => {
    try {
      const token = localStorage.getItem('safenet_token');
      
      const response = await fetch(`http://localhost:3000/api/admin/panic-alerts/${alertId}/resolve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('Alert resolved successfully!');
        fetchAlerts(); // Refresh the list
        setIsModalOpen(false);
      } else {
        alert('Failed to resolve alert');
      }
    } catch (error) {
      console.error('Error resolving alert:', error);
      alert('Error resolving alert');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { class: 'active', text: '🟢 Active', color: '#38a169' },
      resolved: { class: 'resolved', text: '🔵 Resolved', color: '#3182ce' },
      cancelled: { class: 'cancelled', text: '⚫ Cancelled', color: '#a0aec0' }
    };
    const config = statusConfig[status] || statusConfig.active;
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  const getAlertType = (message) => {
    if (message.toLowerCase().includes('panic')) return 'panic';
    if (message.toLowerCase().includes('medical')) return 'medical';
    if (message.toLowerCase().includes('security')) return 'security';
    return 'panic';
  };

  const getTypeBadge = (message) => {
    const type = getAlertType(message);
    const typeConfig = {
      panic: { class: 'panic', text: '🚨 Panic', color: '#e53e3e' },
      medical: { class: 'medical', text: '🏥 Medical', color: '#38a169' },
      security: { class: 'security', text: '🛡️ Security', color: '#d69e2e' }
    };
    const config = typeConfig[type] || typeConfig.panic;
    return <span className={`type-badge ${config.class}`}>{config.text}</span>;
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

  const getDuration = (startTime, endTime = new Date()) => {
    const diff = Math.abs(new Date(endTime) - new Date(startTime));
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  // Fix for rendering contact information
  const renderContactInfo = (alert) => {
    if (!alert.contactsNotifiedDetails || !Array.isArray(alert.contactsNotifiedDetails)) {
      return <div className="contacts-count">0 notified</div>;
    }

    return (
      <div className="contacts-count">
        <span className="count-badge">{alert.contactsNotifiedCount}</span>
        <span className="count-label">notified</span>
      </div>
    );
  };

  // Fix for rendering user information safely
  const renderUserInfo = (alert) => {
    const user = alert.userId || {};
    const firstName = user.firstName || 'Unknown';
    const lastName = user.lastName || 'User';
    const email = user.email || 'No email';
    const mobile = user.mobile || 'No phone';

    return (
      <div className="user-info-cell">
        <div className="user-avatar">
          {firstName.charAt(0)}{lastName.charAt(0)}
        </div>
        <div className="user-details">
          <strong>{firstName} {lastName}</strong>
          <span className="user-email">{email}</span>
          <span className="user-phone">{mobile}</span>
        </div>
      </div>
    );
  };

  // Fix for rendering location information safely
  const renderLocationInfo = (alert) => {
    const location = alert.location || {};
    const city = location.city || 'Unknown City';
    const country = location.country || 'Unknown Country';
    const address = location.address || 'Address not available';

    return (
      <div className="location-info">
        <div className="city">{city}</div>
        <div className="country">{country}</div>
        <div className="address">{address}</div>
      </div>
    );
  };

  return (
    <div className="dashboard">
      {/* <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🚨 Alert Management</h1>
            <p>Monitor and manage emergency alerts in real-time</p>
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
              <div className="stat-card alert-stat">
                <div className="stat-icon">🚨</div>
                <div className="stat-info">
                  <h3>Total Alerts</h3>
                  <p className="stat-number">{stats.totalAlerts}</p>
                  <span className="stat-trend">+12% this week</span>
                </div>
              </div>
              <div className="stat-card alert-stat">
                <div className="stat-icon">🟢</div>
                <div className="stat-info">
                  <h3>Active Now</h3>
                  <p className="stat-number">{stats.activeAlerts}</p>
                  <span className="stat-trend">Requiring attention</span>
                </div>
              </div>
              <div className="stat-card alert-stat">
                <div className="stat-icon">🏙️</div>
                <div className="stat-info">
                  <h3>Cities</h3>
                  <p className="stat-number">{stats.cities}</p>
                  <span className="stat-trend">Global coverage</span>
                </div>
              </div>
              <div className="stat-card alert-stat">
                <div className="stat-icon">⏱️</div>
                <div className="stat-info">
                  <h3>Avg Response</h3>
                  <p className="stat-number">{stats.avgResponseTime}</p>
                  <span className="stat-trend">Response time</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filters Section */}
          <div className="filters-section">
            <div className="filter-group">
              <label>Time Range:</label>
              <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className="filter-select">
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="all">All Time</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Alert Type:</label>
              <select value={alertType} onChange={(e) => setAlertType(e.target.value)} className="filter-select">
                <option value="all">All Types</option>
                <option value="panic">Panic Alerts</option>
                <option value="medical">Medical</option>
                <option value="security">Security</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Status:</label>
              <select className="filter-select">
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <button onClick={fetchAlerts} className="refresh-btn">
              🔄 Refresh Data
            </button>
          </div>

          {/* Alerts Table Section */}
          <div className="alerts-section">
            <div className="section-header">
              <h2>Emergency Alerts ({alerts.length})</h2>
              <span className="subtitle">Real-time emergency alert monitoring and management</span>
            </div>

            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading emergency alerts...</p>
              </div>
            ) : (
              <div className="alerts-table-container">
                <table className="alerts-table">
                  <thead>
                    <tr>
                      <th>User Information</th>
                      <th>Alert Details</th>
                      <th>Location</th>
                      <th>Time & Duration</th>
                      <th>Status</th>
                      <th>Contacts</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map((alert) => (
                      <tr key={alert._id} className={`alert-row ${alert.status}`}>
                        <td>
                          {renderUserInfo(alert)}
                        </td>
                        <td>
                          <div className="alert-details-cell">
                            <div className="alert-id">ID: {alert.alertId}</div>
                            {getTypeBadge(alert.message)}
                            <div className="alert-message-preview">
                              {alert.message && alert.message.length > 50 
                                ? alert.message.substring(0, 50) + '...' 
                                : alert.message || 'No message'}
                            </div>
                          </div>
                        </td>
                        <td>
                          {renderLocationInfo(alert)}
                        </td>
                        <td>
                          <div className="time-info">
                            <div className="timestamp">{formatDate(alert.timestamp)}</div>
                            {alert.status === 'active' && (
                              <div className="duration active">
                                ⏱️ {getDuration(alert.timestamp)} ongoing
                              </div>
                            )}
                            {alert.status === 'resolved' && alert.resolvedAt && (
                              <div className="duration resolved">
                                ✅ Resolved in {getDuration(alert.timestamp, alert.resolvedAt)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          {getStatusBadge(alert.status)}
                        </td>
                        <td>
                          {renderContactInfo(alert)}
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              onClick={() => handleViewDetails(alert)}
                              className="action-btn view-btn"
                              title="View detailed information"
                            >
                              👁️ Details
                            </button>
                            {alert.status === 'active' && (
                              <button
                                onClick={() => handleResolveAlert(alert._id)}
                                className="action-btn resolve-btn"
                                title="Mark as resolved"
                              >
                                ✅ Resolve
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && alerts.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🚨</div>
                <h3>No Alerts Found</h3>
                <p>No emergency alerts match your current filters</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Alert Details Modal */}
      {isModalOpen && selectedAlert && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🚨 Alert Details - {selectedAlert.alertId}</h2>
              <button onClick={() => setIsModalOpen(false)} className="close-btn">✕</button>
            </div>
            
            <div className="modal-body">
              <div className="alert-details-grid">
                <div className="detail-section">
                  <h3>User Information</h3>
                  <div className="detail-item">
                    <label>Name:</label>
                    <span>{(selectedAlert.userId?.firstName || 'Unknown') + ' ' + (selectedAlert.userId?.lastName || 'User')}</span>
                  </div>
                  <div className="detail-item">
                    <label>Email:</label>
                    <span>{selectedAlert.userId?.email || 'No email'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Phone:</label>
                    <span>{selectedAlert.userId?.mobile || 'No phone'}</span>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Alert Information</h3>
                  <div className="detail-item">
                    <label>Alert ID:</label>
                    <span className="alert-id">{selectedAlert.alertId}</span>
                  </div>
                  <div className="detail-item">
                    <label>Type:</label>
                    <span>{getTypeBadge(selectedAlert.message)}</span>
                  </div>
                  <div className="detail-item">
                    <label>Status:</label>
                    <span>{getStatusBadge(selectedAlert.status)}</span>
                  </div>
                  <div className="detail-item">
                    <label>Triggered:</label>
                    <span>{formatDate(selectedAlert.timestamp)}</span>
                  </div>
                  {selectedAlert.resolvedAt && (
                    <div className="detail-item">
                      <label>Resolved:</label>
                      <span>{formatDate(selectedAlert.resolvedAt)}</span>
                    </div>
                  )}
                </div>

                <div className="detail-section">
                  <h3>Location Details</h3>
                  <div className="detail-item">
                    <label>Address:</label>
                    <span>{selectedAlert.location?.address || 'Address not available'}</span>
                  </div>
                  <div className="detail-item">
                    <label>City:</label>
                    <span>{selectedAlert.location?.city || 'Unknown City'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Country:</label>
                    <span>{selectedAlert.location?.country || 'Unknown Country'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Coordinates:</label>
                    <span>
                      {selectedAlert.location?.latitude?.toFixed(4) || 'N/A'}, 
                      {selectedAlert.location?.longitude?.toFixed(4) || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="detail-section full-width">
                  <h3>Emergency Message</h3>
                  <div className="message-content">
                    {selectedAlert.message || 'No message provided'}
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Response Information</h3>
                  <div className="detail-item">
                    <label>Contacts Notified:</label>
                    <span className="contacts-count">
                      {selectedAlert.contactsNotifiedCount || 0} people
                    </span>
                  </div>
                  {selectedAlert.contactsNotifiedDetails && selectedAlert.contactsNotifiedDetails.length > 0 && (
                    <div className="detail-item full-width">
                      <label>Contact Details:</label>
                      <div className="contacts-list">
                        {selectedAlert.contactsNotifiedDetails.map((contact, index) => (
                          <div key={contact._id || index} className="contact-item">
                            <span className="contact-name">{contact.name}</span>
                            <span className="contact-phone">{contact.phone}</span>
                            {contact.email && <span className="contact-email">{contact.email}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="detail-item">
                    <label>Duration:</label>
                    <span>{getDuration(selectedAlert.timestamp, selectedAlert.resolvedAt || new Date())}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <div className="modal-actions">
                {selectedAlert.location?.latitude && selectedAlert.location?.longitude && (
                  <button 
                    onClick={() => window.open(`https://maps.google.com/?q=${selectedAlert.location.latitude},${selectedAlert.location.longitude}`, '_blank')}
                    className="action-btn map-btn"
                  >
                    🗺️ View on Map
                  </button>
                )}
                {selectedAlert.status === 'active' && (
                  <button 
                    onClick={() => handleResolveAlert(selectedAlert._id)}
                    className="action-btn resolve-btn primary"
                  >
                    ✅ Mark as Resolved
                  </button>
                )}
                <button onClick={() => setIsModalOpen(false)} className="action-btn close-btn">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertDetails;