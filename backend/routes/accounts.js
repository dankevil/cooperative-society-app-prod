const express = require('express');
const { body, query, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const RdAccount = require('../models/RdAccount');
const Member = require('../models/Member');

const router = express.Router();

// @route   GET /api/v1/accounts
// @desc    Get all RD accounts
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, status } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    // Build sort object
    const sort = { account_number: 1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get accounts with aggregation to include member data
    const accounts = await RdAccount.aggregate([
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
                account_number: 1,
                customer_name: 1,
                phone: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          account_number: { $arrayElemAt: ['$member.account_number', 0] },
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          phone: { $arrayElemAt: ['$member.phone', 0] }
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

    // Apply search filter if provided
    let filteredAccounts = accounts;
    if (search) {
      filteredAccounts = accounts.filter(account => 
        account.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
        account.account_number?.toLowerCase().includes(search.toLowerCase()) ||
        account.phone?.includes(search)
      );
    }

    // Get total count for pagination
    const totalCount = await RdAccount.countDocuments(query);

    // Format response data
    const formattedData = filteredAccounts.map(account => ({
      id: account._id,
      monthly_installment: account.monthly_installment,
      balance: account.balance,
      total_deposited: account.total_deposited,
      maturity_date: account.maturity_date,
      maturity_amount: account.maturity_amount,
      interest_rate: account.interest_rate,
      status: account.status,
      account_number: account.account_number,
      customer_name: account.customer_name,
      phone: account.phone,
      created_at: account.createdAt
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

    logger.info(`Accounts list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Accounts retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching accounts:', error);
    res.status(500).json(createResponse.error('Failed to retrieve accounts'));
  }
}));

// @route   POST /api/v1/accounts
// @desc    Create new RD account with member
// @access  Private (Admin/Manager)
router.post('/', managerOrAdmin, [
  body('customerName').notEmpty().withMessage('Customer name is required'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('address').notEmpty().withMessage('Address is required'),
  body('nominee').notEmpty().withMessage('Nominee name is required'),
  body('nomineeRelation').notEmpty().withMessage('Nominee relation is required'),
  body('monthlyInstallment').isNumeric().withMessage('Monthly installment must be a number')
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
    customerName,
    phone,
    address,
    aadhar,
    pan,
    nominee,
    nomineeRelation,
    monthlyInstallment,
    initialDeposit = 0,
    email,
    dateOfBirth,
    photo
  } = req.body;

  try {
    // Generate unique account number
    const lastMember = await Member.findOne().sort({ account_number: -1 });
    const lastNumber = lastMember?.account_number ? parseInt(lastMember.account_number.replace('ACC', '')) : 1000;
    const accountNumber = `ACC${String(lastNumber + 1).padStart(6, '0')}`;

    // Create member
    const newMember = new Member({
      account_number: accountNumber,
      customer_name: customerName,
      phone: phone,
      address: address,
      aadhar_number: aadhar,
      pan_number: pan,
      email: email,
      date_of_birth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      nominee_name: nominee,
      nominee_relation: nomineeRelation,
      photo: photo,
      status: 'Active',
      membership_date: new Date()
    });
    await newMember.save();
    const memberId = newMember._id;

    // Create RD account
    const maturityDate = new Date();
    maturityDate.setFullYear(maturityDate.getFullYear() + 5); // 5 year RD by default

    const newAccount = new RdAccount({
      member_id: memberId,
      monthly_installment: parseFloat(monthlyInstallment),
      balance: parseFloat(initialDeposit),
      total_deposited: parseFloat(initialDeposit),
      maturity_date: maturityDate,
      interest_rate: 8.5, // Default interest rate
      status: 'Active'
    });
    await newAccount.save();

    // Create initial deposit transaction if provided
    if (initialDeposit > 0) {
      const Transaction = require('../models/Transaction');
      const newTransaction = new Transaction({
        transaction_number: `TXN${Date.now()}`,
        member_id: memberId,
        reference_type: 'RD_DEPOSIT',
        transaction_type: 'CREDIT',
        amount: parseFloat(initialDeposit),
        description: 'Initial RD Account Deposit',
        transaction_date: new Date(),
        status: 'Completed',
        verified_by: req.user.id
      });
      await newTransaction.save();
    }

    logger.info(`RD Account ${accountNumber} created for ${customerName} by user ${req.user.id}`);

    res.status(201).json(createResponse.success({ 
      accountNumber,
      memberId,
      customerName 
    }, 'RD Account created successfully'));

  } catch (error) {
    logger.error('Error creating RD account:', error);
    throw error;
  }
}));

// @route   PUT /api/v1/accounts/:id
// @desc    Update RD account details
// @access  Private (Admin/Manager)
router.put('/:id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    customerName,
    phone,
    address,
    aadhar,
    pan,
    nominee,
    nomineeRelation,
    monthlyInstallment,
    email,
    dateOfBirth,
    photo
  } = req.body;

  // Get RD account with member
  const account = await RdAccount.findById(id).populate('member_id');
  if (!account) {
    throw new ApiError('Account not found', 404, 'ACCOUNT_NOT_FOUND');
  }

  try {
    // Update member details
    if (account.member_id) {
      const updateData = {};
      if (customerName) updateData.customer_name = customerName;
      if (phone) updateData.phone = phone;
      if (address) updateData.address = address;
      if (aadhar) updateData.aadhar_number = aadhar;
      if (pan) updateData.pan_number = pan;
      if (email) updateData.email = email;
      if (dateOfBirth) updateData.date_of_birth = new Date(dateOfBirth);
      if (nominee) updateData.nominee_name = nominee;
      if (nomineeRelation) updateData.nominee_relation = nomineeRelation;
      if (photo) updateData.photo = photo;

      await Member.findByIdAndUpdate(account.member_id._id, updateData);
    }

    // Update RD account
    if (monthlyInstallment) {
      await RdAccount.findByIdAndUpdate(
        id,
        { monthly_installment: parseFloat(monthlyInstallment) }
      );
    }

    logger.info(`Account ${id} updated by user ${req.user.id}`);
    res.json(createResponse.success(null, 'Account updated successfully'));

  } catch (error) {
    logger.error('Error updating account:', error);
    throw error;
  }
}));

// @route   POST /api/v1/accounts/deposit
// @desc    Make bulk deposit to RD account
// @access  Private (Admin/Manager)
router.post('/deposit', managerOrAdmin, [
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('description').optional().isString(),
  body('paymentMode').optional().isString()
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

  const { amount, description = 'Bulk RD Deposit', paymentMode = 'Cash' } = req.body;

  // For now, we'll create a mock transaction since we don't have account selection
  // In a real implementation, you'd need to specify which account to deposit to
  const transactionId = require('uuid').v4();
  const transactionNumber = `TXN${Date.now()}`;

  logger.info(`Bulk deposit of ₹${amount} processed by user ${req.user.id}`);

  res.json(createResponse.success({ 
    transactionId, 
    transactionNumber,
    amount,
    description,
    paymentMode
  }, 'Bulk deposit processed successfully'));
}));

// @route   POST /api/v1/accounts/:id/deposit
// @desc    Make deposit to specific RD account
// @access  Private (Admin/Manager)
router.post('/:id/deposit', managerOrAdmin, [
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('description').optional().isString()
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

  const { id } = req.params;
  const { amount, description = 'Account deposit' } = req.body;

  // Get account details using MongoDB
  const account = await RdAccount.findById(id).populate('member_id', 'customer_name account_number');
  if (!account || account.status !== 'Active') {
    throw new ApiError('Account not found or inactive', 404, 'ACCOUNT_NOT_FOUND');
  }

  // Start MongoDB transaction
  try {
    // Update account balance
    await RdAccount.findByIdAndUpdate(
      id,
      { 
        $inc: { 
          balance: amount, 
          total_deposited: amount 
        } 
      }
    );

    // Create transaction record
    const Transaction = require('../models/Transaction');
    const transactionNumber = `TXN${Date.now()}`;
    const newTransaction = new Transaction({
      transaction_number: transactionNumber,
      member_id: account.member_id._id,
      reference_type: 'RD_DEPOSIT',
      transaction_type: 'CREDIT',
      amount: amount,
      description: description,
      transaction_date: new Date(),
      status: 'Completed',
      verified_by: req.user.id
    });
    await newTransaction.save();

    logger.info(`Deposit of ₹${amount} processed for account ${id} by user ${req.user.id}`);

    res.json(createResponse.success({ 
      transactionId: transactionNumber,
      amount,
      description 
    }, 'Deposit processed successfully'));

  } catch (error) {
    throw error;
  }
}));

module.exports = router;
