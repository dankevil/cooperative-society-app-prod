const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const Expense = require('../models/Expense');

const router = express.Router();

// @route   GET /api/v1/expenses
// @desc    Get all expenses
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category, dateFrom, dateTo } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (category && category !== 'all') {
      query.category = category;
    }
    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) {
        query.date.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query.date.$lte = new Date(dateTo);
      }
    }

    // Build sort object
    const sort = { date: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get expenses
    const expenses = await Expense.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalCount = await Expense.countDocuments(query);

    // Format response data
    const formattedData = expenses.map(expense => ({
      id: expense._id,
      expense_number: expense.expense_number,
      date: expense.date,
      description: expense.description,
      category: expense.category,
      amount: expense.amount,
      payment_method: expense.payment_method,
      status: expense.status,
      remarks: expense.remarks,
      created_at: expense.createdAt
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

    logger.info(`Expenses list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Expenses retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching expenses:', error);
    res.status(500).json(createResponse.error('Failed to retrieve expenses'));
  }
}));

// @route   POST /api/v1/expenses
// @desc    Create new expense
// @access  Private (Admin/Manager)
router.post('/', managerOrAdmin, [
  body('description').notEmpty().withMessage('Description is required'),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('category').optional().isString(),
  body('payment_method').optional().isIn(['Cash', 'Bank Transfer', 'Cheque'])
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

  const {
    description,
    amount,
    category = 'General',
    payment_method = 'Cash',
    remarks,
    date = new Date().toISOString().split('T')[0]
  } = req.body;

  // Create expense using MongoDB
  const expenseNumber = `EXP${Date.now()}`;

  const newExpense = new Expense({
    expense_number: expenseNumber,
    date: new Date(date),
    description: description,
    category: category,
    amount: parseFloat(amount),
    payment_method: payment_method,
    recorded_by: req.user.id,
    status: 'Approved',
    remarks: remarks
  });

  await newExpense.save();

  logger.info(`Expense ${newExpense._id} created by user ${req.user.id}`);

  res.status(201).json(createResponse.success(
    { expenseId: newExpense._id, expenseNumber },
    'Expense recorded successfully'
  ));
}));

module.exports = router;
