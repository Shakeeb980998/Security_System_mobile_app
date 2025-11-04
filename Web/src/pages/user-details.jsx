import React, { useState, useEffect } from 'react';
import './user-details.css';

const UserDetails = ({ user, onLogout }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userContacts, setUserContacts] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredUsers, setFilteredUsers] = useState([]);

  useEffect(() => {
    fetchAllUsers();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = users.filter(user => 
        user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(users);
    }
  }, [searchTerm, users]);

  const fetchAllUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch('http://localhost:3000/api/admin/users', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
        setFilteredUsers(data.users);
      } else {
        console.error('Failed to fetch users');
        alert('Failed to load users data');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      alert('Error loading users data');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserContacts = async (userId) => {
    try {
      setContactsLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch(`http://localhost:3000/api/admin/users/${userId}/contacts`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUserContacts(data.contacts);
      } else {
        console.error('Failed to fetch user contacts');
        alert('Failed to load contacts data');
      }
    } catch (error) {
      console.error('Error fetching user contacts:', error);
      alert('Error loading contacts data');
    } finally {
      setContactsLoading(false);
    }
  };

  const handleViewContacts = async (user) => {
    setSelectedUser(user);
    await fetchUserContacts(user._id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
    setUserContacts([]);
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

  const getStatusBadge = (user) => {
    const isActive = user.lastLogin && (Date.now() - new Date(user.lastLogin).getTime()) < 24 * 60 * 60 * 1000;
    return (
      <span className={`status-badge ${isActive ? 'active' : 'inactive'}`}>
        {isActive ? '🟢 Active' : '⚫ Inactive'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading users data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <main className="dashboard-main">
        <div className="dashboard-content">
          {/* Statistics Section */}
          <div className="stats-section">
<div className="stats-grid">
  <div className="stat-card" style={{ background: 'black', color: 'white', border: '1px solid #333' }}>
    <div className="stat-icon">👥</div>
    <div className="stat-info">
      <h3 style={{ color: 'white', margin: 0, padding: 0 }}>Total Users</h3>
      <p className="stat-number" style={{ color: 'white', margin: '0.5rem 0 0 0' }}>{users.length}</p>
    </div>
  </div>
  <div className="stat-card" style={{ background: 'black', color: 'white', border: '1px solid #333' }}>
    <div className="stat-icon">📞</div>
    <div className="stat-info">
      <h3 style={{ color: 'white', margin: 0, padding: 0 }}>Active Sessions</h3>
      <p className="stat-number" style={{ color: 'white', margin: '0.5rem 0 0 0' }}>
        {users.filter(u => u.lastLogin && (Date.now() - new Date(u.lastLogin).getTime()) < 24 * 60 * 60 * 1000).length}
      </p>
    </div>
  </div>
  <div className="stat-card" style={{ background: 'black', color: 'white', border: '1px solid #333' }}>
    <div className="stat-icon">🆕</div>
    <div className="stat-info">
      <h3 style={{ color: 'white', margin: 0, padding: 0 }}>New Today</h3>
      <p className="stat-number" style={{ color: 'white', margin: '0.5rem 0 0 0' }}>
        {users.filter(u => {
          const created = new Date(u.createdAt);
          const today = new Date();
          return created.toDateString() === today.toDateString();
        }).length}
      </p>
    </div>
  </div>
  <div className="stat-card" style={{ background: 'black', color: 'white', border: '1px solid #333' }}>
    <div className="stat-icon">📊</div>
    <div className="stat-info">
      <h3 style={{ color: 'white', margin: 0, padding: 0 }}>Verified</h3>
      <p className="stat-number" style={{ color: 'white', margin: '0.5rem 0 0 0' }}>
        {users.filter(u => u.isVerified).length}
      </p>
    </div>
  </div>
</div>
          </div>

          {/* Search and Controls */}
          <div className="controls-section">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search users by name, email, or username..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <span className="search-icon">🔍</span>
            </div>
            <button onClick={fetchAllUsers} className="refresh-btn">
              🔄 Refresh
            </button>
          </div>

          {/* Users Table */}
          <div className="users-section">
            <div className="section-header">
              <h2>Registered Users ({filteredUsers.length})</h2>
              <span className="subtitle">Manage and view user details</span>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👥</div>
                <h3>No users found</h3>
                <p>No users match your search criteria</p>
              </div>
            ) : (
              <div className="users-table-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>User Info</th>
                      <th>Contact</th>
                      <th>Status</th>
                      <th>Registration</th>
                      <th>Last Login</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user._id} className="user-row">
                        <td>
                          <div className="user-info-cell">
                            <div className="user-avatar">
                              {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                            </div>
                            <div className="user-details">
                              <strong>{user.firstName} {user.lastName}</strong>
                              <span className="username">@{user.username}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="contact-info">
                            <div className="email">{user.email}</div>
                            <div className="phone">{user.mobile || 'No phone'}</div>
                          </div>
                        </td>
                        <td>
                          {getStatusBadge(user)}
                          <div className="gender-tag">
                            {user.gender || 'Not specified'}
                          </div>
                        </td>
                        <td>
                          <div className="date-info">
                            {formatDate(user.createdAt)}
                          </div>
                        </td>
                        <td>
                          <div className="date-info">
                            {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                          </div>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              onClick={() => handleViewContacts(user)}
                              className="action-btn contacts-btn"
                              title="View Emergency Contacts"
                            >
                              📞 Contacts
                            </button>
                            <button
                              className="action-btn view-btn"
                              title="View User Details"
                            >
                              👁️ View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Contacts Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                📞 Emergency Contacts - {selectedUser?.firstName} {selectedUser?.lastName}
              </h2>
              <button onClick={handleCloseModal} className="close-btn">
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              {contactsLoading ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Loading contacts...</p>
                </div>
              ) : userContacts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📞</div>
                  <h3>No Emergency Contacts</h3>
                  <p>This user hasn't added any emergency contacts yet.</p>
                </div>
              ) : (
                <div className="contacts-grid">
                  {userContacts.map((contact) => (
                    <div key={contact._id} className="contact-card">
                      <div className="contact-header">
                        <div className="contact-avatar">
                          {contact.name?.charAt(0)}
                        </div>
                        <div className="contact-info">
                          <h4>{contact.name}</h4>
                          <span className="relationship">{contact.relationship || 'Emergency Contact'}</span>
                        </div>
                        {contact.isEmergency && (
                          <span className="emergency-badge">🚨 Emergency</span>
                        )}
                      </div>
                      
                      <div className="contact-details">
                        <div className="contact-detail">
                          <span className="detail-label">📱 Phone:</span>
                          <span className="detail-value">{contact.phone}</span>
                        </div>
                        {contact.email && (
                          <div className="contact-detail">
                            <span className="detail-label">📧 Email:</span>
                            <span className="detail-value">{contact.email}</span>
                          </div>
                        )}
                        <div className="contact-detail">
                          <span className="detail-label">📅 Added:</span>
                          <span className="detail-value">
                            {formatDate(contact.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="modal-footer">
              <button onClick={handleCloseModal} className="close-modal-btn">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDetails;