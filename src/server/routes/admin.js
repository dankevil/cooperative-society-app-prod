const express = require('express');
const Admin = require('../models/Admin');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/managers - Get list of managers
router.get('/managers', authenticateToken, async (req, res) => {
  try {
    const managers = await Admin.find({}, '-adminCode'); // Exclude password
    res.json({ success: true, managers });
  } catch (error) {
    console.error('Error fetching managers:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/admin/managers - Add new manager
router.post('/managers', authenticateToken, async (req, res) => {
  try {
    const { adminName, adminCode } = req.body;

    if (!adminName || !adminCode) {
      return res.status(400).json({ success: false, error: 'Name and code are required' });
    }

    const existingAdmin = await Admin.findOne({ adminCode });
    if (existingAdmin) {
      return res.status(400).json({ success: false, error: 'Admin code already exists' });
    }

    const adminId = `ADMIN${Date.now()}`;
    const newAdmin = new Admin({
      adminId,
      adminName,
      adminCode,
      role: 'manager',
    });

    await newAdmin.save();
    res.json({ success: true, message: 'Manager added successfully' });
  } catch (error) {
    console.error('Error adding manager:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// DELETE /api/admin/managers/:adminId - Remove manager
router.delete('/managers/:adminId', authenticateToken, async (req, res) => {
  try {
    const { adminId } = req.params;

    const admin = await Admin.findOne({ adminId });
    if (!admin) {
      return res.status(404).json({ success: false, error: 'Manager not found' });
    }

    if (admin.role === 'main') {
      return res.status(400).json({ success: false, error: 'Cannot delete main admin' });
    }

    await Admin.deleteOne({ adminId });
    res.json({ success: true, message: 'Manager removed successfully' });
  } catch (error) {
    console.error('Error removing manager:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
