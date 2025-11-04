// Authentication service
export const authService = {
  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('safenet_token');
    const user = localStorage.getItem('safenet_user');
    return !!(token && user);
  },

  // Get current user
  getCurrentUser: () => {
    const userStr = localStorage.getItem('safenet_user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Login function
  login: async (username, password) => {
    // Simulate API call
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (username === 'admin' && password === 'SafeNET@2024') {
          const userData = {
            token: 'safenet-token-' + Date.now(),
            user: {
              id: 1,
              username: 'admin',
              name: 'System Administrator',
              role: 'super_admin',
              lastLogin: new Date().toLocaleString()
            }
          };
          resolve(userData);
        } else {
          reject(new Error('Invalid credentials'));
        }
      }, 1500);
    });
  },

  // Logout function
  logout: () => {
    localStorage.removeItem('safenet_token');
    localStorage.removeItem('safenet_user');
  },

  // Get auth headers for API calls
  getAuthHeaders: () => {
    const token = localStorage.getItem('safenet_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }
};

export default authService;