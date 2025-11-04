const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

// Protect routes with Clerk authentication
const requireAuth = ClerkExpressRequireAuth();

// Optional: Middleware to get user from token without requiring auth
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return ClerkExpressRequireAuth()(req, res, next);
  }
  next();
};

module.exports = { requireAuth, optionalAuth };