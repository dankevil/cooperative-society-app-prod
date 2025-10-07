const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const Transaction = require('../models/Transaction');
const Member = require('../models/Member');

const router = express.Router();

// @route   GET /api/v1/transactions
// @desc    Get all transactions
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type, dateFrom, dateTo } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (type && type !== 'all') {
      query.reference_type = type;
    }
    if (dateFrom || dateTo) {
      query.transaction_date = {};
      if (dateFrom) {
        query.transaction_date.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query.transaction_date.$lte = new Date(dateTo);
      }
    }

    // Build sort object
    const sort = { transaction_date: -1, createdAt: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get transactions with aggregation to include member data
    const transactions = await Transaction.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'members',
          localField: 'member_id',
          foreignField: '_id',
          as: 'member',
          pipeline: [
            {
              $project: {
                customer_name: 1,
                account_number: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          account_number: { $arrayElemAt: ['$member.account_number', 0] }
        }
      },
      {
        $project: {
          member: 0
        }
      },
      { $sort: sort },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    // Get total count for pagination
    const totalCount = await Transaction.countDocuments(query);

    // Format response data
    const formattedData = transactions.map(transaction => ({
      id: transaction._id,
      transaction_number: transaction.transaction_number,
      reference_type: transaction.reference_type,
      transaction_type: transaction.transaction_type,
      amount: transaction.amount,
      description: transaction.description,
      payment_method: transaction.payment_method,
      transaction_date: transaction.transaction_date,
      status: transaction.status,
      customer_name: transaction.customer_name,
      account_number: transaction.account_number,
      created_at: transaction.createdAt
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

    logger.info(`Transactions list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Transactions retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching transactions:', error);
    res.status(500).json(createResponse.error('Failed to retrieve transactions'));
  }
}));

// @route   POST /api/v1/transactions
// @desc    Create new transaction
// @access  Private (Admin/Manager)
router.post('/', managerOrAdmin, [
  body('member_id').optional().isString(),
  body('reference_type').isIn(['RD_DEPOSIT', 'EMI_PAYMENT', 'POSTPAID_PAYMENT', 'LOAN_DISBURSEMENT', 'EXPENSE', 'OTHER']),
  body('transaction_type').isIn(['DEBIT', 'CREDIT']),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('description').notEmpty().withMessage('Description is required')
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
    member_id,
    reference_type,
    transaction_type,
    amount,
    description,
    payment_method = 'Cash',
    transaction_date = new Date().toISOString().split('T')[0]
  } = req.body;

  // Verify member exists if member_id provided using MongoDB
  if (member_id) {
    const member = await Member.findById(member_id);
    if (!member) {
      throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
    }
  }

  // Create transaction using MongoDB
  const transactionNumber = `TXN${Date.now()}`;

  const newTransaction = new Transaction({
    transaction_number: transactionNumber,
    member_id: member_id || null,
    reference_type: reference_type,
    transaction_type: transaction_type,
    amount: parseFloat(amount),
    description: description,
    payment_method: payment_method,
    transaction_date: new Date(transaction_date),
    status: 'Completed',
    verified_by: req.user.id
  });

  await newTransaction.save();

  logger.info(`Transaction ${newTransaction._id} created by user ${req.user.id}`);

  res.status(201).json(createResponse.success(
    { transactionId: newTransaction._id, transactionNumber },
    'Transaction created successfully'
  ));
}));

module.exports = router;
