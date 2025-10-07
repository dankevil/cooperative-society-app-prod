const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { adminOnly, managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const User = require('../models/User');

const router = express.Router();

// @route   GET /api/v1/managers
// @desc    Get all managers
// @access  Private (Admin Only)
router.get('/', adminOnly, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role, status } = req.query;

  try {
    // Build MongoDB query filters
    const query = {
      role: { $in: ['admin', 'manager'] }
    };
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { full_name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (role && role !== 'all') {
      query.role = role;
    }
    if (status && status !== 'all') {
      query.is_active = status === 'active';
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get managers with pagination
    const managers = await User.find(query)
      .select('-password_hash')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const totalCount = await User.countDocuments(query);

    // Format response data
    const formattedData = managers.map(manager => ({
      id: manager._id,
      username: manager.username,
      full_name: manager.full_name,
      email: manager.email,
      role: manager.role,
      is_active: manager.is_active,
      last_login: manager.last_login,
      created_at: manager.createdAt,
      updated_at: manager.updatedAt
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
      total: totalCount,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };

    res.json(createResponse.success(formattedData, 'Managers retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching managers:', error);
    res.status(500).json(createResponse.error('Failed to retrieve managers'));
  }
}));

// @route   POST /api/v1/managers
// @desc    Create a new manager
// @access  Private (Admin Only)
router.post('/', adminOnly, [
  body('username').notEmpty().withMessage('Username is required'),
  body('fullName').notEmpty().withMessage('Full name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('role').isIn(['admin', 'manager']).withMessage('Role must be admin or manager'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError('Validation failed', 400, 'VALIDATION_ERROR', errors.array());
  }

  const { username, fullName, email, password, role } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });
    
    if (existingUser) {
      throw new ApiError('User with this username or email already exists', 409, 'DUPLICATE_USER');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new manager
    const newManager = new User({
      username,
      full_name: fullName,
      email,
      password_hash: hashedPassword,
      role,
      is_active: true
    });

    await newManager.save();

    // Format response data
    const formattedManager = {
      id: newManager._id,
      username: newManager.username,
      full_name: newManager.full_name,
      email: newManager.email,
      role: newManager.role,
      is_active: newManager.is_active,
      last_login: newManager.last_login,
      created_at: newManager.createdAt,
      updated_at: newManager.updatedAt
    };

    logger.info(`Admin ${req.user.username} created new manager: ${username} (${newManager._id})`);

    res.status(201).json(createResponse.success(formattedManager, 'Manager created successfully'));
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('Error creating manager:', error);
    res.status(500).json(createResponse.error('Failed to create manager'));
  }
}));

// @route   PUT /api/v1/managers/:id
// @desc    Update manager details
// @access  Private (Admin Only)
router.put('/:id', adminOnly, [
  body('fullName').optional().notEmpty().withMessage('Full name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('role').optional().isIn(['admin', 'manager']).withMessage('Role must be admin or manager'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError('Validation failed', 400, 'VALIDATION_ERROR', errors.array());
  }

  const { id } = req.params;
  const { fullName, email, role, isActive } = req.body;

  // Find existing manager using MongoDB
  const existingManager = await User.findOne({ 
    _id: id, 
    role: { $in: ['admin', 'manager'] } 
  });

  if (!existingManager) {
    throw new ApiError('Manager not found', 404, 'MANAGER_NOT_FOUND');
  }

  // Build update object
  const updates = {};
  if (fullName !== undefined) updates.full_name = fullName;
  if (email !== undefined) updates.email = email;
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.is_active = isActive;

  if (Object.keys(updates).length === 0) {
    return res.json(createResponse.success({}, 'No changes provided for update'));
  }

  // Update manager using MongoDB
  Object.assign(existingManager, updates);
  await existingManager.save();

  // Format response
  const formattedManager = {
    id: existingManager._id,
    username: existingManager.username,
    full_name: existingManager.full_name,
    email: existingManager.email,
    role: existingManager.role,
    is_active: existingManager.is_active,
    last_login: existingManager.last_login,
    created_at: existingManager.createdAt,
    updated_at: existingManager.updatedAt
  };

  logger.info(`Admin ${req.user.username} updated manager: ${existingManager.username} (${id})`);

  res.json(createResponse.success(formattedManager, 'Manager updated successfully'));
}));

// @route   PUT /api/v1/managers/:id/reset-password
// @desc    Reset manager password
// @access  Private (Admin Only)
router.put('/:id/reset-password', adminOnly, [
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters long'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError('Validation failed', 400, 'VALIDATION_ERROR', errors.array());
  }

  const { id } = req.params;
  const { newPassword } = req.body;

  // Find existing manager using MongoDB
  const existingManager = await User.findOne({ 
    _id: id, 
    role: { $in: ['admin', 'manager'] } 
  });

  if (!existingManager) {
    throw new ApiError('Manager not found', 404, 'MANAGER_NOT_FOUND');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Update password using MongoDB
  existingManager.password_hash = hashedPassword;
  await existingManager.save();

  logger.info(`Admin ${req.user.username} reset password for manager ID: ${id}`);

  res.json(createResponse.success({}, 'Manager password reset successfully'));
}));

// @route   DELETE /api/v1/managers/:id
// @desc    Delete a manager
// @access  Private (Admin Only)
router.delete('/:id', adminOnly, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Find existing manager using MongoDB
  const existingManager = await User.findOne({ 
    _id: id, 
    role: { $in: ['admin', 'manager'] } 
  });

  if (!existingManager) {
    throw new ApiError('Manager not found', 404, 'MANAGER_NOT_FOUND');
  }

  // Delete manager using MongoDB
  await User.findByIdAndDelete(id);

  logger.info(`Admin ${req.user.username} deleted manager ID: ${id}`);

  res.json(createResponse.success({}, 'Manager deleted successfully'));
}));

module.exports = router;
