const express = require('express');
const Settings = require('../models/Settings');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/settings - Get system settings
router.get('/', authenticateToken, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
      await settings.save();
    }
    res.json({ success: true, settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// PUT /api/settings - Update system settings
router.put('/', authenticateToken, async (req, res) => {
  try {
    const { penaltyAmount } = req.body;

    if (penaltyAmount < 0) {
      return res.status(400).json({ success: false, error: 'Penalty amount must be non-negative' });
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    settings.penaltyAmount = penaltyAmount;
    await settings.save();

    res.json({ success: true, message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
