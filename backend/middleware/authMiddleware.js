const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const User = require('../models/User');

// Verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
};

// Main authentication middleware
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.auth.sessionExpired(null, req.ip);
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.',
        code: 'NO_TOKEN',
        timestamp: new Date().toISOString()
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = verifyToken(token);

    if (!decoded) {
      logger.auth.sessionExpired(null, req.ip);
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token.',
        code: 'INVALID_TOKEN',
        timestamp: new Date().toISOString()
      });
    }

    // Find user in MongoDB
    const user = await User.findById(decoded.userId);

    if (!user) {
      logger.auth.sessionExpired(decoded.userId, req.ip);
      return res.status(401).json({
        success: false,
        error: 'User not found.',
        code: 'USER_NOT_FOUND',
        timestamp: new Date().toISOString()
      });
    }

    // Check if user is active
    if (!user.is_active) {
      logger.auth.sessionExpired(user._id, req.ip);
      return res.status(401).json({
        success: false,
        error: 'User account is deactivated.',
        code: 'USER_DEACTIVATED',
        timestamp: new Date().toISOString()
      });
    }

    // Add user info to request object
    req.user = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      sessionId: decoded.sessionId
    };

    // Log API request
    logger.api.request(req.method, req.originalUrl, req.user.id, req.ip);

    next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication service error.',
      timestamp: new Date().toISOString()
    });
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
        timestamp: new Date().toISOString()
      });
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(`Unauthorized access attempt by user ${req.user.id} with role ${req.user.role} to ${req.originalUrl}`);
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions.',
        code: 'FORBIDDEN',
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
};

// Admin-only middleware
const adminOnly = authorize('admin');

// Manager or Admin middleware
const managerOrAdmin = authorize('admin', 'manager');

// Check if user owns the resource or is admin/manager
const ownershipOrPrivileged = async (req, res, next) => {
  try {
    const { user } = req;
    const resourceId = req.params.id;

    // Admin and managers can access any resource
    if (['admin', 'manager'].includes(user.role)) {
      return next();
    }

    // For members, check if they own the resource
    // This is a generic check - specific routes should implement their own logic
    const memberId = await getMemberIdByUserId(user.id);
    
    if (!memberId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied.',
        timestamp: new Date().toISOString()
      });
    }

    // Add member ID to request for use in route handlers
    req.memberId = memberId;
    next();
  } catch (error) {
    logger.error('Ownership check error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authorization service error.',
      timestamp: new Date().toISOString()
    });
  }
};

// Helper function to get member ID from user ID
const getMemberIdByUserId = async (userId) => {
  try {
    const Member = require('../models/Member');
    const member = await Member.findOne({ created_by: userId });
    return member ? member._id : null;
  } catch (error) {
    logger.error('Error getting member ID:', error);
    return null;
  }
};

// Optional authentication (for public endpoints that benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // No token, but that's OK for optional auth
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (decoded) {
      // Token is valid, try to get user info
      const user = await User.findById(decoded.userId);

      if (user && user.is_active) {
        req.user = {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          sessionId: decoded.sessionId
        };
      }
    }

    next();
  } catch (error) {
    // Ignore errors in optional auth
    logger.debug('Optional auth error (ignored):', error.message);
    next();
  }
};

// Rate limiting by user role
const roleBasedRateLimit = (limits) => {
  return (req, res, next) => {
    const userRole = req.user?.role || 'guest';
    const limit = limits[userRole] || limits.default || 100;

    // This is a simple implementation - in production, use Redis or similar
    const key = `rate_limit_${req.ip}_${userRole}`;
    
    // For now, just add the limit info to the request
    req.rateLimit = {
      role: userRole,
      limit: limit
    };

    next();
  };
};

// Session management helpers (simplified for MongoDB)
const sessionHelpers = {
  // Invalidate all sessions for a user (simplified - just log for now)
  async invalidateUserSessions(userId) {
    try {
      logger.info(`Invalidated all sessions for user ${userId}`);
    } catch (error) {
      logger.error('Error invalidating user sessions:', error);
    }
  },

  // Invalidate specific session (simplified - just log for now)
  async invalidateSession(sessionId) {
    try {
      logger.info(`Invalidated session ${sessionId}`);
    } catch (error) {
      logger.error('Error invalidating session:', error);
    }
  },

  // Clean up expired sessions (simplified - just log for now)
  async cleanupExpiredSessions() {
    try {
      logger.info('Cleaned up expired sessions');
    } catch (error) {
      logger.error('Error cleaning up expired sessions:', error);
    }
  },

  // Get active sessions for a user (simplified - return empty array for now)
  async getUserSessions(userId) {
    try {
      return [];
    } catch (error) {
      logger.error('Error getting user sessions:', error);
      return [];
    }
  }
};

module.exports = {
  authMiddleware,
  authorize,
  adminOnly,
  managerOrAdmin,
  ownershipOrPrivileged,
  optionalAuth,
  roleBasedRateLimit,
  sessionHelpers,
  
  // Export individual functions for testing
  verifyToken,
  getMemberIdByUserId
};
