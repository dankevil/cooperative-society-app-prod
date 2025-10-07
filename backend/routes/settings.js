const express = require('express');
const { body, validationResult } = require('express-validator');

const { createResponse, asyncHandler } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const SocietySettings = require('../models/SocietySettings');
const logger = require('../utils/logger');

const router = express.Router();

// @route   GET /api/v1/settings
// @desc    Get society settings
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    const settings = await SocietySettings.find().sort({ setting_key: 1 });

    // Convert to key-value object
    const settingsObj = {};
    settings.forEach(setting => {
      let value = setting.setting_value;
      
      // Convert based on data type
      if (setting.data_type === 'number') {
        value = parseFloat(value);
      } else if (setting.data_type === 'boolean') {
        value = value === 'true';
      } else if (setting.data_type === 'json') {
        try {
          value = JSON.parse(value);
        } catch (e) {
          value = value;
        }
      }
      
      settingsObj[setting.setting_key] = {
        value,
        description: setting.description,
        dataType: setting.data_type
      };
    });

    res.json(createResponse.success(settingsObj, 'Settings retrieved successfully'));
  } catch (error) {
    logger.error('Error retrieving settings:', error);
    res.status(500).json(createResponse.error('Failed to retrieve settings'));
  }
}));

// @route   PUT /api/v1/settings
// @desc    Update society settings
// @access  Private (Admin/Manager)
router.put('/', managerOrAdmin, [
  body('settings').isObject().withMessage('Settings must be an object')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { settings } = req.body;

  try {
    // Update each setting
    for (const [key, value] of Object.entries(settings)) {
      await SocietySettings.findOneAndUpdate(
        { setting_key: key },
        { 
          setting_value: value.toString(),
          updated_by: req.user.id,
          updated_at: new Date()
        },
        { upsert: true, new: true }
      );
    }

    res.json(createResponse.success(null, 'Settings updated successfully'));
  } catch (error) {
    logger.error('Error updating settings:', error);
    res.status(500).json(createResponse.error('Failed to update settings'));
  }
}));

// @route   POST /api/v1/settings/basic
// @desc    Update basic society settings
// @access  Private (Admin/Manager)
router.post('/basic', managerOrAdmin, [
  body('societyName').notEmpty().withMessage('Society name is required'),
  body('societyAddress').notEmpty().withMessage('Society address is required'),
  body('contactPhone').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('contactEmail').optional().isEmail().withMessage('Valid email required'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { societyName, societyAddress, contactPhone, contactEmail } = req.body;

  try {
    const settings = [
      { key: 'society_name', value: societyName },
      { key: 'society_address', value: societyAddress },
      { key: 'contact_phone', value: contactPhone || '' },
      { key: 'contact_email', value: contactEmail || '' }
    ];

    for (const setting of settings) {
      await SocietySettings.findOneAndUpdate(
        { setting_key: setting.key },
        { 
          setting_value: setting.value,
          updated_by: req.user.id,
          updated_at: new Date()
        },
        { upsert: true, new: true }
      );
    }

    res.json(createResponse.success(null, 'Basic settings updated successfully'));
  } catch (error) {
    logger.error('Error updating basic settings:', error);
    res.status(500).json(createResponse.error('Failed to update basic settings'));
  }
}));

// @route   POST /api/v1/settings/financial
// @desc    Update financial settings
// @access  Private (Admin/Manager)
router.post('/financial', managerOrAdmin, [
  body('rdInterestRate').isNumeric().withMessage('RD interest rate must be numeric'),
  body('emiInterestRate').isNumeric().withMessage('EMI interest rate must be numeric'),
  body('postpaidInterestRate').isNumeric().withMessage('Postpaid interest rate must be numeric'),
  body('penaltyAmount').isNumeric().withMessage('Penalty amount must be numeric'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { rdInterestRate, emiInterestRate, postpaidInterestRate, penaltyAmount } = req.body;

  try {
    const settings = [
      { key: 'rd_interest_rate', value: rdInterestRate.toString() },
      { key: 'emi_interest_rate', value: emiInterestRate.toString() },
      { key: 'postpaid_interest_rate', value: postpaidInterestRate.toString() },
      { key: 'penalty_amount', value: penaltyAmount.toString() }
    ];

    for (const setting of settings) {
      await SocietySettings.findOneAndUpdate(
        { setting_key: setting.key },
        { 
          setting_value: setting.value,
          updated_by: req.user.id,
          updated_at: new Date()
        },
        { upsert: true, new: true }
      );
    }

    res.json(createResponse.success(null, 'Financial settings updated successfully'));
  } catch (error) {
    logger.error('Error updating financial settings:', error);
    res.status(500).json(createResponse.error('Failed to update financial settings'));
  }
}));

module.exports = router;
