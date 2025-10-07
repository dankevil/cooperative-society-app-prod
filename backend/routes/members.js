const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin, ownershipOrPrivileged } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');

const router = express.Router();

// Member validation rules
const memberValidation = [
  body('customer_name')
    .notEmpty()
    .withMessage('Customer name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Customer name must be between 2 and 100 characters'),
  
  body('phone')
    .optional()
    .isMobilePhone('en-IN')
    .withMessage('Please provide a valid Indian mobile number'),
  
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  
  body('monthly_installment')
    .isNumeric()
    .withMessage('Monthly installment must be a number')
    .custom((value) => {
      if (parseFloat(value) < 500) {
        throw new Error('Monthly installment must be at least ₹500');
      }
      return true;
    }),
  
  body('nominee_name')
    .notEmpty()
    .withMessage('Nominee name is required'),
  
  body('nominee_relation')
    .notEmpty()
    .withMessage('Nominee relation is required'),
  
  body('aadhar_number')
    .optional()
    .matches(/^\d{12}$/)
    .withMessage('Aadhar number must be 12 digits'),
  
  body('pan_number')
    .optional()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
    .withMessage('Invalid PAN number format')
];

// Generate unique account number
const generateAccountNumber = async () => {
  const year = new Date().getFullYear();

  // Get the last account number for this year
  const lastAccount = await Member.findOne({
    account_number: new RegExp(`RD/${year}/`)
  }).sort({ account_number: -1 });

  let nextNumber = 1001;
  if (lastAccount) {
    const lastNumber = parseInt(lastAccount.account_number.split('/')[2]);
    nextNumber = lastNumber + 1;
  }

  return `RD/${year}/${nextNumber.toString().padStart(4, '0')}`;
};

// Generate unique customer ID
const generateCustomerId = async () => {
  const lastCustomer = await Member.findOne({
    customer_id: new RegExp('CUST')
  }).sort({ customer_id: -1 });

  let nextNumber = 1;
  if (lastCustomer) {
    const lastNumber = parseInt(lastCustomer.customer_id.replace('CUST', ''));
    nextNumber = lastNumber + 1;
  }

  return `CUST${nextNumber.toString().padStart(4, '0')}`;
};

// @route   GET /api/v1/members
// @desc    Get all members with filtering and pagination
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().isLength({ max: 100 }).withMessage('Search term too long'),
  query('status').optional().isIn(['Active', 'Inactive', 'Closed', 'all']).withMessage('Invalid status'),
], asyncHandler(async (req, res) => {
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

  const { page = 1, limit = 20, search, status, sortBy = 'account_number', sortOrder = 'asc' } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { customer_name: { $regex: search, $options: 'i' } },
        { account_number: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get members with aggregation to include related data
    const members = await Member.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'rdaccounts',
          localField: '_id',
          foreignField: 'member_id',
          as: 'rd_account',
          pipeline: [
            { $match: { status: 'Active' } }
          ]
        }
      },
      {
        $lookup: {
          from: 'emiloans',
          localField: '_id',
          foreignField: 'member_id',
          as: 'emi_loans',
          pipeline: [
            { $match: { status: 'Active' } },
            { $group: { _id: null, outstanding: { $sum: '$outstanding_balance' } } }
          ]
        }
      },
      {
        $lookup: {
          from: 'postpaidloans',
          localField: '_id',
          foreignField: 'member_id',
          as: 'postpaid_loans',
          pipeline: [
            { $match: { status: 'Active' } },
            { $group: { _id: null, outstanding: { $sum: '$outstanding_balance' } } }
          ]
        }
      },
      {
        $addFields: {
          rd_balance: { $ifNull: [{ $arrayElemAt: ['$rd_account.balance', 0] }, 0] },
          monthly_installment: { $ifNull: [{ $arrayElemAt: ['$rd_account.monthly_installment', 0] }, 0] },
          emi_outstanding: { $ifNull: [{ $arrayElemAt: ['$emi_loans.outstanding', 0] }, 0] },
          postpaid_outstanding: { $ifNull: [{ $arrayElemAt: ['$postpaid_loans.outstanding', 0] }, 0] }
        }
      },
      {
        $project: {
          rd_account: 0,
          emi_loans: 0,
          postpaid_loans: 0
        }
      },
      { $sort: sort },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    // Get total count for pagination
    const totalCount = await Member.countDocuments(query);

    // Format response data
    const formattedData = members.map(member => ({
      id: member._id,
      account_number: member.account_number,
      customer_id: member.customer_id,
      customer_name: member.customer_name,
      phone: member.phone,
      email: member.email,
      address: member.address,
      nominee_name: member.nominee_name,
      nominee_relation: member.nominee_relation,
      status: member.status,
      opened_date: member.opened_date,
      rd_balance: member.rd_balance,
      monthly_installment: member.monthly_installment,
      emi_outstanding: member.emi_outstanding,
      postpaid_outstanding: member.postpaid_outstanding,
      total_outstanding: member.emi_outstanding + member.postpaid_outstanding,
      created_at: member.createdAt,
      updated_at: member.updatedAt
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

    logger.info(`Members list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Members retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching members:', error);
    res.status(500).json(createResponse.error('Failed to retrieve members'));
  }
}));

// @route   GET /api/v1/members/:id
// @desc    Get single member by ID
// @access  Private (Admin/Manager or Member owns the record)
router.get('/:id', ownershipOrPrivileged, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get member with MongoDB aggregation
  const member = await Member.aggregate([
    { $match: { _id: mongoose.Types.ObjectId(id) } },
    {
      $lookup: {
        from: 'rdaccounts',
        localField: '_id',
        foreignField: 'member_id',
        as: 'rd_account',
        pipeline: [
          { $match: { status: 'Active' } }
        ]
      }
    },
    {
      $lookup: {
        from: 'emiloans',
        localField: '_id',
        foreignField: 'member_id',
        as: 'emi_loans',
        pipeline: [
          { $match: { status: 'Active' } },
          { $group: { _id: null, count: { $sum: 1 }, outstanding: { $sum: '$outstanding_balance' } } }
        ]
      }
    },
    {
      $lookup: {
        from: 'postpaidloans',
        localField: '_id',
        foreignField: 'member_id',
        as: 'postpaid_loans',
        pipeline: [
          { $match: { status: 'Active' } },
          { $group: { _id: null, count: { $sum: 1 }, outstanding: { $sum: '$outstanding_balance' } } }
        ]
      }
    },
    {
      $lookup: {
        from: 'transactions',
        localField: '_id',
        foreignField: 'member_id',
        as: 'recent_transactions',
        pipeline: [
          { $sort: { transaction_date: -1, createdAt: -1 } },
          { $limit: 10 }
        ]
      }
    },
    {
      $addFields: {
        rd_balance: { $ifNull: [{ $arrayElemAt: ['$rd_account.balance', 0] }, 0] },
        monthly_installment: { $ifNull: [{ $arrayElemAt: ['$rd_account.monthly_installment', 0] }, 0] },
        maturity_date: { $ifNull: [{ $arrayElemAt: ['$rd_account.maturity_date', 0] }, null] },
        maturity_amount: { $ifNull: [{ $arrayElemAt: ['$rd_account.maturity_amount', 0] }, 0] },
        interest_rate: { $ifNull: [{ $arrayElemAt: ['$rd_account.interest_rate', 0] }, 0] },
        active_emi_loans: { $ifNull: [{ $arrayElemAt: ['$emi_loans.count', 0] }, 0] },
        emi_outstanding: { $ifNull: [{ $arrayElemAt: ['$emi_loans.outstanding', 0] }, 0] },
        active_postpaid_loans: { $ifNull: [{ $arrayElemAt: ['$postpaid_loans.count', 0] }, 0] },
        postpaid_outstanding: { $ifNull: [{ $arrayElemAt: ['$postpaid_loans.outstanding', 0] }, 0] }
      }
    },
    {
      $project: {
        rd_account: 0,
        emi_loans: 0,
        postpaid_loans: 0
      }
    }
  ]);

  if (member.length === 0) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  const memberData = member[0];

  // Format response
  const formattedMemberData = {
    id: memberData._id,
    account_number: memberData.account_number,
    customer_id: memberData.customer_id,
    customer_name: memberData.customer_name,
    phone: memberData.phone,
    email: memberData.email,
    address: memberData.address,
    nominee_name: memberData.nominee_name,
    nominee_relation: memberData.nominee_relation,
    status: memberData.status,
    opened_date: memberData.opened_date,
    rd_balance: memberData.rd_balance,
    monthly_installment: memberData.monthly_installment,
    maturity_date: memberData.maturity_date,
    maturity_amount: memberData.maturity_amount,
    interest_rate: memberData.interest_rate,
    active_emi_loans: memberData.active_emi_loans,
    emi_outstanding: memberData.emi_outstanding,
    active_postpaid_loans: memberData.active_postpaid_loans,
    postpaid_outstanding: memberData.postpaid_outstanding,
    total_outstanding: memberData.emi_outstanding + memberData.postpaid_outstanding,
    recent_transactions: memberData.recent_transactions.map(t => ({
      id: t._id,
      transaction_number: t.transaction_number,
      reference_type: t.reference_type,
      transaction_type: t.transaction_type,
      amount: t.amount,
      description: t.description,
      transaction_date: t.transaction_date,
      status: t.status
    }))
  };

  res.json(createResponse.success(formattedMemberData, 'Member details retrieved successfully'));
}));

// @route   POST /api/v1/members
// @desc    Create new member
// @access  Private (Admin/Manager)
router.post('/', managerOrAdmin, memberValidation, asyncHandler(async (req, res) => {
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

  const {
    customer_name,
    phone,
    email,
    address,
    date_of_birth,
    aadhar_number,
    pan_number,
    nominee_name,
    nominee_relation,
    nominee_phone,
    monthly_installment,
    initial_deposit = 0
  } = req.body;

  // Check for duplicate phone or email using MongoDB
  if (phone) {
    const existingPhone = await Member.findOne({
      phone,
      status: { $ne: 'Closed' }
    });
    if (existingPhone) {
      return res.status(400).json({
        success: false,
        error: 'Phone number already exists',
        code: 'DUPLICATE_PHONE',
        timestamp: new Date().toISOString()
      });
    }
  }

  if (email) {
    const existingEmail = await Member.findOne({
      email,
      status: { $ne: 'Closed' }
    });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        error: 'Email already exists',
        code: 'DUPLICATE_EMAIL',
        timestamp: new Date().toISOString()
      });
    }
  }

  // Generate unique identifiers
  const memberId = uuidv4();
  const accountNumber = await generateAccountNumber();
  const customerId = await generateCustomerId();

  // Calculate maturity details
  const maturityDate = new Date();
  maturityDate.setFullYear(maturityDate.getFullYear() + 5); // 5 year term

  const interestRate = 8.5; // Default interest rate
  const totalMonths = 60; // 5 years
  const totalInvestment = parseFloat(monthly_installment) * totalMonths + parseFloat(initial_deposit);
  const maturityAmount = totalInvestment * (1 + (interestRate / 100) * 5); // Simple interest for 5 years

  // Start MongoDB transaction
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // Create member
      const newMember = new Member({
        _id: memberId,
        account_number: accountNumber,
        customer_id: customerId,
        customer_name,
        phone,
        email,
        address,
        date_of_birth: date_of_birth ? new Date(date_of_birth) : undefined,
        aadhar_number,
        pan_number,
        nominee_name,
        nominee_relation,
        nominee_phone,
        status: 'Active',
        opened_date: new Date(),
        created_by: req.user.id
      });
      await newMember.save({ session });

      // Create RD account
      const newRdAccount = new RdAccount({
        member_id: memberId,
        monthly_installment: parseFloat(monthly_installment),
        balance: parseFloat(initial_deposit),
        total_deposited: parseFloat(initial_deposit),
        maturity_date: maturityDate,
        maturity_amount: maturityAmount,
        interest_rate: interestRate,
        status: 'Active'
      });
      await newRdAccount.save({ session });

      // Create initial deposit transaction if provided
      if (parseFloat(initial_deposit) > 0) {
        const newTransaction = new Transaction({
          transaction_number: `TXN${Date.now()}`,
          member_id: memberId,
          reference_type: 'RD_DEPOSIT',
          transaction_type: 'CREDIT',
          amount: parseFloat(initial_deposit),
          description: 'Initial deposit',
          transaction_date: new Date(),
          status: 'Completed',
          verified_by: req.user.id
        });
        await newTransaction.save({ session });
      }
    });

    // Log business operation
    logger.business.accountCreated(accountNumber, customer_name, req.user.id);

    // Fetch the created member
    const createdMember = await Member.findById(memberId);

    res.status(201).json(createResponse.success({
      id: createdMember._id,
      account_number: createdMember.account_number,
      customer_id: createdMember.customer_id,
      customer_name: createdMember.customer_name,
      phone: createdMember.phone,
      email: createdMember.email,
      address: createdMember.address,
      nominee_name: createdMember.nominee_name,
      nominee_relation: createdMember.nominee_relation,
      status: createdMember.status,
      opened_date: createdMember.opened_date
    }, 'Member created successfully'));

  } catch (error) {
    throw error;
  } finally {
    await session.endSession();
  }
}));

// @route   PUT /api/v1/members/:id
// @desc    Update member
// @access  Private (Admin/Manager)
router.put('/:id', managerOrAdmin, [
  body('customer_name').optional().isLength({ min: 2, max: 100 }),
  body('phone').optional().isMobilePhone('en-IN'),
  body('email').optional().isEmail(),
  body('monthly_installment').optional().isNumeric(),
], asyncHandler(async (req, res) => {
  const { id } = req.params;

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

  // Check if member exists
  const existingMember = await Member.findById(id);
  if (!existingMember) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  const allowedFields = [
    'customer_name', 'phone', 'email', 'address', 'date_of_birth',
    'aadhar_number', 'pan_number', 'nominee_name', 'nominee_relation',
    'nominee_phone', 'status'
  ];

  // Build update object dynamically
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No valid fields to update',
      timestamp: new Date().toISOString()
    });
  }

  // Check for duplicates on phone/email if being updated
  if (updates.phone) {
    const duplicatePhone = await Member.findOne({
      phone: updates.phone,
      _id: { $ne: id },
      status: { $ne: 'Closed' }
    });
    if (duplicatePhone) {
      return res.status(400).json({
        success: false,
        error: 'Phone number already exists',
        code: 'DUPLICATE_PHONE',
        timestamp: new Date().toISOString()
      });
    }
  }

  if (updates.email) {
    const duplicateEmail = await Member.findOne({
      email: updates.email,
      _id: { $ne: id },
      status: { $ne: 'Closed' }
    });
    if (duplicateEmail) {
      return res.status(400).json({
        success: false,
        error: 'Email already exists',
        code: 'DUPLICATE_EMAIL',
        timestamp: new Date().toISOString()
      });
    }
  }

  // Update member
  Object.assign(existingMember, updates);
  await existingMember.save();

  // Update monthly installment in RD account if changed
  if (req.body.monthly_installment) {
    await RdAccount.findOneAndUpdate(
      { member_id: id, status: 'Active' },
      { monthly_installment: parseFloat(req.body.monthly_installment) }
    );
  }

  logger.info(`Member ${id} updated by user ${req.user.id}`);

  res.json(createResponse.success({
    id: existingMember._id,
    account_number: existingMember.account_number,
    customer_id: existingMember.customer_id,
    customer_name: existingMember.customer_name,
    phone: existingMember.phone,
    email: existingMember.email,
    address: existingMember.address,
    nominee_name: existingMember.nominee_name,
    nominee_relation: existingMember.nominee_relation,
    status: existingMember.status,
    opened_date: existingMember.opened_date
  }, 'Member updated successfully'));
}));

// @route   DELETE /api/v1/members/:id
// @desc    Delete/Close member account
// @access  Private (Admin only)
router.delete('/:id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if member exists
  const existingMember = await Member.findById(id);
  if (!existingMember) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  // Check for outstanding loans using MongoDB aggregation
  const outstandingLoans = await Promise.all([
    EmiLoan.countDocuments({ member_id: id, status: 'Active' }),
    PostpaidLoan.countDocuments({ member_id: id, status: 'Active' })
  ]);

  const totalLoans = outstandingLoans[0] + outstandingLoans[1];

  if (totalLoans > 0) {
    return res.status(400).json({
      success: false,
      error: 'Cannot close account with outstanding loans',
      code: 'OUTSTANDING_LOANS',
      timestamp: new Date().toISOString()
    });
  }

  // Instead of deleting, mark as closed (soft delete)
  existingMember.status = 'Closed';
  await existingMember.save();

  // Close RD account
  await RdAccount.findOneAndUpdate(
    { member_id: id },
    { status: 'Closed' }
  );

  logger.info(`Member account ${id} closed by user ${req.user.id}`);

  res.json(createResponse.success(null, 'Member account closed successfully'));
}));

// @route   GET /api/v1/members/:id/transactions
// @desc    Get member's transaction history
// @access  Private (Admin/Manager or Member owns the record)
router.get('/:id/transactions', ownershipOrPrivileged, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page = 1, limit = 20, type } = req.query;

  try {
    // Build MongoDB query filters
    const query = { member_id: id };
    if (type && type !== 'all') {
      query.reference_type = type;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get transactions with pagination
    const transactions = await Transaction.find(query)
      .sort({ transaction_date: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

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

    res.json(createResponse.success(formattedData, 'Member transactions retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching member transactions:', error);
    res.status(500).json(createResponse.error('Failed to retrieve member transactions'));
  }
}));

// @route   GET /api/v1/members/payment-components
// @desc    Get member's payment components (RD, EMI, penalties)
// @access  Private (Member/Manager/Admin)
router.get('/payment-components', ownershipOrPrivileged, asyncHandler(async (req, res) => {
  try {
    const memberId = req.user.role === 'member' ? req.user.id : req.query.member_id;
    
    if (!memberId) {
      throw new ApiError('Member ID is required', 400, 'MISSING_MEMBER_ID');
    }

    const paymentComponents = [];

    // Get RD account details
    const rdAccount = await RdAccount.findOne({ member_id: memberId, status: 'Active' });
    if (rdAccount) {
      paymentComponents.push({
        id: `rd-${rdAccount._id}`,
        type: 'rd',
        description: `Monthly RD Installment - ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`,
        amount: rdAccount.monthly_installment,
        selected: true,
        dueDate: new Date().toISOString().split('T')[0]
      });
    }

    // Get EMI loan details
    const emiLoans = await EmiLoan.find({ member_id: memberId, status: 'Active' });
    for (const loan of emiLoans) {
      paymentComponents.push({
        id: `emi-${loan._id}`,
        type: 'emi',
        description: `EMI Payment - ${loan.purpose || 'Personal Loan'}`,
        amount: loan.monthly_emi,
        selected: true,
        dueDate: loan.next_due_date || new Date().toISOString().split('T')[0]
      });
    }

    // Get postpaid loan details
    const postpaidLoans = await PostpaidLoan.find({ member_id: memberId, status: 'Active' });
    for (const loan of postpaidLoans) {
      const monthlyInterest = (loan.outstanding_balance * loan.interest_rate) / 100;
      paymentComponents.push({
        id: `postpaid-${loan._id}`,
        type: 'postpaid',
        description: `Postpaid Interest - ${loan.purpose || 'Credit Line'}`,
        amount: monthlyInterest,
        selected: true,
        dueDate: loan.due_date || new Date().toISOString().split('T')[0]
      });
    }

    // Check for penalties (simplified - in real implementation, calculate based on overdue payments)
    const hasOverduePayments = await Transaction.findOne({
      member_id: memberId,
      reference_type: 'PENALTY',
      transaction_date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 1)) }
    });

    if (hasOverduePayments) {
      paymentComponents.push({
        id: 'penalty-current',
        type: 'penalty',
        description: 'Late Payment Penalty',
        amount: 500, // Default penalty amount
        selected: false,
        dueDate: new Date().toISOString().split('T')[0]
      });
    }

    res.json(createResponse.success(paymentComponents, 'Payment components retrieved successfully'));
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('Error fetching payment components:', error);
    res.status(500).json(createResponse.error('Failed to retrieve payment components'));
  }
}));

// @route   GET /api/v1/members/dashboard
// @desc    Get member dashboard data
// @access  Private (Member/Manager/Admin)
router.get('/dashboard', ownershipOrPrivileged, asyncHandler(async (req, res) => {
  try {
    const memberId = req.user.role === 'member' ? req.user.id : req.query.member_id;
    
    if (!memberId) {
      throw new ApiError('Member ID is required', 400, 'MISSING_MEMBER_ID');
    }

    // Get member account details
    const rdAccount = await RdAccount.findOne({ member_id: memberId, status: 'Active' });
    
    // Get member loans
    const emiLoans = await EmiLoan.find({ member_id: memberId, status: 'Active' });
    const postpaidLoans = await PostpaidLoan.find({ member_id: memberId, status: 'Active' });
    
    // Get recent transactions
    const recentTransactions = await Transaction.find({ member_id: memberId })
      .sort({ transaction_date: -1 })
      .limit(5)
      .lean();

    // Calculate dashboard data
    const dashboardData = {
      accountBalance: rdAccount?.balance || 0,
      monthlyInstallment: rdAccount?.monthly_installment || 0,
      activeLoans: emiLoans.length + postpaidLoans.length,
      totalLoanAmount: emiLoans.reduce((sum, loan) => sum + loan.outstanding_balance, 0) +
                     postpaidLoans.reduce((sum, loan) => sum + loan.outstanding_balance, 0),
      nextPaymentDate: emiLoans.length > 0 ? emiLoans[0].next_due_date : 
                      postpaidLoans.length > 0 ? postpaidLoans[0].due_date : null,
      nextPaymentAmount: emiLoans.length > 0 ? emiLoans[0].monthly_emi : 
                        postpaidLoans.length > 0 ? (postpaidLoans[0].outstanding_balance * postpaidLoans[0].interest_rate / 100) : 0,
      overduePayments: 0, // Calculate based on due dates
      recentTransactions: recentTransactions.map(transaction => ({
        id: transaction._id,
        date: transaction.transaction_date,
        description: transaction.description,
        amount: transaction.amount,
        type: transaction.transaction_type
      }))
    };

    res.json(createResponse.success(dashboardData, 'Member dashboard data retrieved successfully'));
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('Error fetching member dashboard:', error);
    res.status(500).json(createResponse.error('Failed to retrieve member dashboard data'));
  }
}));

module.exports = router;
