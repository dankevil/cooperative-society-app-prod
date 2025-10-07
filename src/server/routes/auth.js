const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const router = express.Router();

// Generate JWT token
const generateToken = (admin) => {
  return jwt.sign(
    { adminId: admin.adminId, role: admin.role },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '24h' }
  );
};

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { managerCode } = req.body;

    if (!managerCode) {
      return res.status(400).json({ success: false, error: 'Manager code is required' });
    }

    // Find admin by code
    const admin = await Admin.findOne({
      adminCode: { $exists: true }
    });

    if (!admin) {
      return res.status(401).json({ success: false, error: 'Invalid manager code' });
    }

    // Check if password matches (assuming adminCode is hashed)
    const isMatch = await bcrypt.compare(managerCode, admin.adminCode);

    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid manager code' });
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    // Generate token
    const token = generateToken(admin);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        adminId: admin.adminId,
        adminName: admin.adminName,
        role: admin.role,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
  // In a real app, you might blacklist the token here
  res.json({ success: true, message: 'Logged out successfully' });
});

// Verify endpoint
router.post('/verify', async (req, res) => {
  try {
    const { managerCode, operation } = req.body;

    if (!managerCode) {
      return res.status(400).json({ success: false, error: 'Manager code is required' });
    }

    // Find admin by code
    const admin = await Admin.findOne({
      adminCode: { $exists: true }
    });

    if (!admin) {
      return res.status(401).json({ success: false, error: 'Invalid manager code' });
    }

    const isMatch = await bcrypt.compare(managerCode, admin.adminCode);

    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid manager code' });
    }

    res.json({
      success: true,
      message: 'Verification successful',
      user: {
        adminId: admin.adminId,
        adminName: admin.adminName,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
