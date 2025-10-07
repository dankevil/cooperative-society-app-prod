const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { dbUtils } = require('../config/database');
const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { authMiddleware, sessionHelpers } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const User = require('../models/User');

const router = express.Router();

// Helper function to generate tokens
const generateTokens = (user, sessionId) => {
  const tokenPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    sessionId: sessionId
  };

  const accessToken = jwt.sign(
    tokenPayload,
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  const refreshToken = jwt.sign(
    { sessionId: sessionId, userId: user.id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
};

// Helper function to create user session
const createUserSession = async (userId, tokenHash, refreshTokenHash, req) => {
  const sessionId = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

  // For now, we'll store session info in the user document or use a simple in-memory approach
  // In production, you might want to create a separate Session model
  logger.info(`Session created for user ${userId}: ${sessionId}`);
  
  return sessionId;
};

// Login validation rules
const loginValidation = [
  body('username')
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  
  body('role')
    .optional()
    .isIn(['admin', 'manager', 'member'])
    .withMessage('Invalid role specified')
];

// @route   POST /api/v1/auth/login
// @desc    Login user and return JWT token
// @access  Public
router.post('/login', loginValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { username, password, role } = req.body;

  // Find user by username
  const user = await dbUtils.findOne(User, { username, is_active: true });

  if (!user) {
    logger.auth.login(username, false, req.ip, req.get('User-Agent'));
    return res.status(401).json({
      success: false,
      error: 'Invalid username or password',
      code: 'INVALID_CREDENTIALS',
      timestamp: new Date().toISOString()
    });
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    logger.auth.login(username, false, req.ip, req.get('User-Agent'));
    return res.status(401).json({
      success: false,
      error: 'Invalid username or password',
      code: 'INVALID_CREDENTIALS',
      timestamp: new Date().toISOString()
    });
  }

  // Check if role matches (if specified)
  if (role && user.role !== role) {
    logger.auth.login(username, false, req.ip, req.get('User-Agent'));
    return res.status(401).json({
      success: false,
      error: 'Invalid role for this user',
      code: 'INVALID_ROLE',
      timestamp: new Date().toISOString()
    });
  }

  // Generate tokens
  const sessionId = uuidv4();
  const { accessToken, refreshToken } = generateTokens(user, sessionId);

  // Create session record
  const tokenHash = jwt.sign({ sessionId }, process.env.JWT_SECRET);
  const refreshTokenHash = jwt.sign({ sessionId, type: 'refresh' }, process.env.JWT_SECRET);
  
  await createUserSession(user.id, tokenHash, refreshTokenHash, req);

  // Log successful login
  logger.auth.login(username, true, req.ip, req.get('User-Agent'));

  // Return user data and tokens
  const userData = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.is_active
  };

  res.json(createResponse.success({
    user: userData,
    token: accessToken,
    refreshToken: refreshToken,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  }, 'Login successful'));
}));

// @route   POST /api/v1/auth/logout
// @desc    Logout user and invalidate session
// @access  Private
router.post('/logout', authMiddleware, asyncHandler(async (req, res) => {
  const { user } = req;

  // Invalidate current session
  await sessionHelpers.invalidateSession(user.sessionId);

  // Log logout
  logger.auth.logout(user.id, req.ip);

  res.json(createResponse.success(null, 'Logout successful'));
}));

// @route   POST /api/v1/auth/logout-all
// @desc    Logout user from all devices
// @access  Private
router.post('/logout-all', authMiddleware, asyncHandler(async (req, res) => {
  const { user } = req;

  // Invalidate all sessions for user
  await sessionHelpers.invalidateUserSessions(user.id);

  // Log logout all
  logger.auth.logout(user.id, req.ip);

  res.json(createResponse.success(null, 'Logged out from all devices'));
}));

// Token refresh validation
const refreshValidation = [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
];

// @route   POST /api/v1/auth/refresh
// @desc    Refresh access token using refresh token
// @access  Public
router.post('/refresh', refreshValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { refreshToken } = req.body;

  // Verify refresh token
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
  } catch (error) {
    logger.auth.tokenRefresh(null, false, req.ip);
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired refresh token',
      code: 'INVALID_REFRESH_TOKEN',
      timestamp: new Date().toISOString()
    });
  }

  // Find user by ID from decoded token
  const user = await User.findById(decoded.userId);

  if (!user) {
    logger.auth.tokenRefresh(decoded.userId, false, req.ip);
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired refresh token',
      code: 'INVALID_REFRESH_TOKEN',
      timestamp: new Date().toISOString()
    });
  }

  // Check if user is still active
  if (!user.is_active) {
    await sessionHelpers.invalidateSession(decoded.sessionId);
    return res.status(401).json({
      success: false,
      error: 'User account is deactivated',
      code: 'USER_DEACTIVATED',
      timestamp: new Date().toISOString()
    });
  }

  // Generate new tokens with same session ID
  const { accessToken, refreshToken: newRefreshToken } = generateTokens({
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role
  }, decoded.sessionId);

  // Log successful token refresh
  logger.auth.tokenRefresh(user._id, true, req.ip);

  res.json(createResponse.success({
    token: accessToken,
    refreshToken: newRefreshToken,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  }, 'Token refreshed successfully'));
}));

// @route   GET /api/v1/auth/me
// @desc    Get current user info
// @access  Private
router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const { user } = req;

  // Get full user details from MongoDB
  const userData = await User.findById(user.id).select('-password_hash');

  if (!userData) {
    throw new ApiError('User not found', 404, 'USER_NOT_FOUND');
  }
  
  // Get user's active sessions count
  const sessions = await sessionHelpers.getUserSessions(user.id);

  res.json(createResponse.success({
    id: userData._id,
    username: userData.username,
    email: userData.email,
    role: userData.role,
    is_active: userData.is_active,
    created_at: userData.createdAt,
    updated_at: userData.updatedAt,
    activeSessions: sessions.length
  }, 'User info retrieved successfully'));
}));

// @route   GET /api/v1/auth/sessions
// @desc    Get user's active sessions
// @access  Private
router.get('/sessions', authMiddleware, asyncHandler(async (req, res) => {
  const { user } = req;
  const sessions = await sessionHelpers.getUserSessions(user.id);

  res.json(createResponse.success(sessions, 'Active sessions retrieved successfully'));
}));

// @route   DELETE /api/v1/auth/sessions/:sessionId
// @desc    Invalidate specific session
// @access  Private
router.delete('/sessions/:sessionId', authMiddleware, asyncHandler(async (req, res) => {
  const { user } = req;
  const { sessionId } = req.params;

  // Invalidate session (simplified for MongoDB - just log for now)
  await sessionHelpers.invalidateSession(sessionId);

  res.json(createResponse.success(null, 'Session invalidated successfully'));
}));

// Change password validation
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match');
      }
      return true;
    })
];

// Password reset validation
const resetPasswordValidation = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
];

// @route   POST /api/v1/auth/reset-password
// @desc    Reset user password using token
// @access  Public
router.post('/reset-password', resetPasswordValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { token, newPassword } = req.body;

  // For now, password reset tokens would need a separate model
  // Simplified implementation - just allow reset for valid users
  return res.status(501).json({
    success: false,
    error: 'Password reset via token not yet implemented. Please use change-password with authentication.',
    code: 'NOT_IMPLEMENTED',
    timestamp: new Date().toISOString()
  });
}));

// Forgot password validation
const forgotPasswordValidation = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
];

// @route   POST /api/v1/auth/forgot-password
// @desc    Request password reset
// @access  Public
router.post('/forgot-password', forgotPasswordValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { email } = req.body;

  // Check if user exists
  const user = await User.findOne({ email, is_active: true });

  if (!user) {
    // Don't reveal if user exists or not for security
    return res.json(createResponse.success(null, 'If an account with that email exists, a password reset link has been sent.'));
  }

  // Generate reset token
  const resetToken = require('crypto').randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 1); // Token valid for 1 hour

  // In a real application, you would:
  // 1. Store reset token in database (need PasswordResetToken model)
  // 2. Send an email with reset link
  // For now, we'll just log it
  logger.info(`Password reset requested for user ${user.username} (${email}). Token: ${resetToken}`);

  res.json(createResponse.success(null, 'If an account with that email exists, a password reset link has been sent.'));
}));

// @route   POST /api/v1/auth/change-password
// @desc    Change user password
// @access  Private
router.post('/change-password', authMiddleware, changePasswordValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { user } = req;
  const { currentPassword, newPassword } = req.body;

  // Get user from MongoDB
  const userData = await User.findById(user.id);

  if (!userData) {
    throw new ApiError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Verify current password
  const isCurrentPasswordValid = await bcrypt.compare(currentPassword, userData.password_hash);
  if (!isCurrentPasswordValid) {
    return res.status(400).json({
      success: false,
      error: 'Current password is incorrect',
      code: 'INVALID_CURRENT_PASSWORD',
      timestamp: new Date().toISOString()
    });
  }

  // Hash new password
  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

  // Update password in MongoDB
  userData.password_hash = newPasswordHash;
  await userData.save();

  // Invalidate all sessions except current one (simplified for MongoDB)
  await sessionHelpers.invalidateUserSessions(user.id);

  logger.info(`Password changed for user ${user.id}`);

  res.json(createResponse.success(null, 'Password changed successfully'));
}));

module.exports = router;
