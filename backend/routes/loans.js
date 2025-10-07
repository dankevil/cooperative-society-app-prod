const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const LoanApplication = require('../models/LoanApplication');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Member = require('../models/Member');

const router = express.Router();

// @route   GET /api/v1/loans/applications
// @desc    Get loan applications
// @access  Private (Admin/Manager)
router.get('/applications', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'all' } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status !== 'all') {
      query.status = status;
    }

    // Build sort object
    const sort = { application_date: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get loan applications with aggregation to include member data
    const applications = await LoanApplication.aggregate([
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
                account_number: 1,
                phone: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          account_number: { $arrayElemAt: ['$member.account_number', 0] },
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

    // Get total count for pagination
    const totalCount = await LoanApplication.countDocuments(query);

    // Format response data
    const formattedData = applications.map(app => ({
      id: app._id,
      application_number: app.application_number,
      loan_type: app.loan_type,
      amount: app.amount,
      term_months: app.term_months,
      purpose: app.purpose,
      interest_rate: app.interest_rate,
      monthly_emi: app.monthly_emi,
      total_amount: app.total_amount,
      application_date: app.application_date,
      status: app.status,
      approved_at: app.approved_at,
      customer_name: app.customer_name,
      account_number: app.account_number,
      phone: app.phone,
      created_at: app.createdAt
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

    logger.info(`Loan applications list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Loan applications retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching loan applications:', error);
    res.status(500).json(createResponse.error('Failed to retrieve loan applications'));
  }
}));

// @route   POST /api/v1/loans/applications
// @desc    Create loan application
// @access  Private (Admin/Manager)
router.post('/applications', managerOrAdmin, [
  body('customerId').optional().notEmpty().withMessage('Customer ID is required'),
  body('member_id').optional().notEmpty().withMessage('Member ID is required'),
  body('loanType').optional().isIn(['EMI', 'Postpaid']).withMessage('Invalid loan type'),
  body('loan_type').optional().isIn(['EMI', 'Postpaid']).withMessage('Invalid loan type'),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('termMonths').optional().isInt({ min: 1 }).withMessage('Term must be at least 1 month'),
  body('term_months').optional().isInt({ min: 1 }).withMessage('Term must be at least 1 month'),
  body('purpose').notEmpty().withMessage('Purpose is required')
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

  // Support both camelCase and snake_case for compatibility
  const member_id = req.body.customerId || req.body.member_id;
  const loan_type = req.body.loanType || req.body.loan_type;
  const amount = req.body.amount;
  const term_months = req.body.termMonths || req.body.term_months;
  const purpose = req.body.purpose;

  if (!member_id || !loan_type || !term_months) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields',
      timestamp: new Date().toISOString()
    });
  }

  // Verify member exists using MongoDB
  const member = await Member.findOne({ _id: member_id, status: 'Active' });
  
  if (!member) {
    throw new ApiError('Member not found or inactive', 404, 'MEMBER_NOT_FOUND');
  }

  // Calculate loan details
  const interestRate = loan_type === 'EMI' ? 12 : 2.5; // 12% for EMI, 2.5% monthly for postpaid
  let monthlyEmi = 0;
  let totalAmount = parseFloat(amount);

  if (loan_type === 'EMI') {
    const monthlyRate = interestRate / 100 / 12;
    monthlyEmi = amount * monthlyRate * Math.pow(1 + monthlyRate, term_months) / 
                 (Math.pow(1 + monthlyRate, term_months) - 1);
    totalAmount = monthlyEmi * term_months;
  } else {
    totalAmount = amount * (1 + (interestRate / 100) * (term_months / 12));
  }

  // Create application using MongoDB
  const applicationNumber = `LOAN${Date.now()}`;

  const newApplication = new LoanApplication({
    application_number: applicationNumber,
    member_id: member_id,
    loan_type: loan_type,
    amount: parseFloat(amount),
    term_months: parseInt(term_months),
    purpose: purpose,
    interest_rate: interestRate,
    monthly_emi: monthlyEmi,
    total_amount: totalAmount,
    application_date: new Date(),
    status: 'Pending'
  });

  await newApplication.save();

  logger.info(`Loan application ${newApplication._id} created by user ${req.user.id}`);

  res.status(201).json(createResponse.success(
    { applicationId: newApplication._id, applicationNumber },
    'Loan application submitted successfully'
  ));
}));

// @route   PUT /api/v1/loans/applications/:id/approve
// @desc    Approve loan application
// @access  Private (Admin/Manager)
router.put('/applications/:id/approve', managerOrAdmin, [
  body('status').optional().isIn(['Approved', 'Rejected']),
  body('remarks').optional().isString(),
  body('approvedAmount').optional().isNumeric(),
  body('approvedInterestRate').optional().isNumeric()
], asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get application details using MongoDB
  const application = await LoanApplication.findOne({ 
    _id: id, 
    status: 'Pending' 
  }).populate('member_id', 'customer_name');

  if (!application) {
    throw new ApiError('Application not found or already processed', 404, 'APPLICATION_NOT_FOUND');
  }

  try {
    // Update application status
    application.status = 'Approved';
    application.approved_by = req.user.id;
    application.approved_at = new Date();
    await application.save();

    // Create loan record based on type
    if (application.loan_type === 'EMI') {
      const loanNumber = `EMILN${Date.now()}`;
      const nextDueDate = new Date();
      nextDueDate.setMonth(nextDueDate.getMonth() + 1);
      
      const newEmiLoan = new EmiLoan({
        loan_number: loanNumber,
        application_id: id,
        member_id: application.member_id._id,
        principal_amount: application.amount,
        interest_rate: application.interest_rate,
        term_months: application.term_months,
        monthly_emi: application.monthly_emi,
        total_amount: application.total_amount,
        disbursed_amount: application.amount,
        outstanding_balance: application.amount,
        next_due_date: nextDueDate,
        disbursed_date: new Date(),
        status: 'Active',
        purpose: application.purpose
      });
      await newEmiLoan.save();
    } else {
      const loanNumber = `POSTLN${Date.now()}`;
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + application.term_months);
      
      const newPostpaidLoan = new PostpaidLoan({
        loan_number: loanNumber,
        application_id: id,
        member_id: application.member_id._id,
        principal_amount: application.amount,
        interest_rate: application.interest_rate,
        term_months: application.term_months,
        monthly_interest: (application.amount * application.interest_rate) / 100,
        total_amount: application.total_amount,
        outstanding_balance: application.total_amount,
        disbursed_date: new Date(),
        due_date: dueDate,
        status: 'Active',
        purpose: application.purpose
      });
      await newPostpaidLoan.save();
    }

    const customerName = application.member_id?.customer_name || 'Unknown';
    logger.info(`Loan application ${id} approved by user ${req.user.id}`);

    res.json(createResponse.success(null, 'Loan application approved successfully'));

  } catch (error) {
    throw error;
  }
}));

// @route   GET /api/v1/loans/emi
// @desc    Get EMI loans
// @access  Private (Admin/Manager)
router.get('/emi', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'all', customerId } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status !== 'all') {
      query.status = status;
    }
    if (customerId) {
      query.member_id = customerId;
    }

    // Build sort object
    const sort = { disbursed_date: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get EMI loans with aggregation to include member data
    const loans = await EmiLoan.aggregate([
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
                account_number: 1,
                phone: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          account_number: { $arrayElemAt: ['$member.account_number', 0] },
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

    // Get total count for pagination
    const totalCount = await EmiLoan.countDocuments(query);

    // Format response data
    const formattedData = loans.map(loan => ({
      id: loan._id,
      loan_number: loan.loan_number,
      principal_amount: loan.principal_amount,
      interest_rate: loan.interest_rate,
      term_months: loan.term_months,
      monthly_emi: loan.monthly_emi,
      total_amount: loan.total_amount,
      disbursed_amount: loan.disbursed_amount,
      outstanding_balance: loan.outstanding_balance,
      next_due_date: loan.next_due_date,
      disbursed_date: loan.disbursed_date,
      status: loan.status,
      purpose: loan.purpose,
      customer_name: loan.customer_name,
      account_number: loan.account_number,
      phone: loan.phone,
      created_at: loan.createdAt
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

    logger.info(`EMI loans list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'EMI loans retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching EMI loans:', error);
    res.status(500).json(createResponse.error('Failed to retrieve EMI loans'));
  }
}));

// @route   GET /api/v1/loans/postpaid
// @desc    Get postpaid loans
// @access  Private (Admin/Manager)
router.get('/postpaid', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'all', customerId } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status !== 'all') {
      query.status = status;
    }
    if (customerId) {
      query.member_id = customerId;
    }

    // Build sort object
    const sort = { disbursed_date: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get postpaid loans with aggregation to include member data
    const loans = await PostpaidLoan.aggregate([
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
                account_number: 1,
                phone: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          account_number: { $arrayElemAt: ['$member.account_number', 0] },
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

    // Get total count for pagination
    const totalCount = await PostpaidLoan.countDocuments(query);

    // Format response data
    const formattedData = loans.map(loan => ({
      id: loan._id,
      loan_number: loan.loan_number,
      principal_amount: loan.principal_amount,
      interest_rate: loan.interest_rate,
      term_months: loan.term_months,
      monthly_interest: loan.monthly_interest,
      total_amount: loan.total_amount,
      disbursed_amount: loan.disbursed_amount,
      outstanding_balance: loan.outstanding_balance,
      next_due_date: loan.next_due_date,
      disbursed_date: loan.disbursed_date,
      status: loan.status,
      purpose: loan.purpose,
      customer_name: loan.customer_name,
      account_number: loan.account_number,
      phone: loan.phone,
      created_at: loan.createdAt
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

    logger.info(`Postpaid loans list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Postpaid loans retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching postpaid loans:', error);
    res.status(500).json(createResponse.error('Failed to retrieve postpaid loans'));
  }
}));

// @route   POST /api/v1/loans/postpaid
// @desc    Create a new postpaid loan (credit line)
// @access  Private (Admin/Manager)
router.post('/postpaid', managerOrAdmin, [
  body('member_id').notEmpty().withMessage('Member ID is required'),
  body('credit_limit').isNumeric().withMessage('Credit limit must be a number'),
  body('interest_rate').optional().isNumeric().withMessage('Interest rate must be a number'),
  body('billing_cycle').optional().isIn(['monthly', 'quarterly', 'yearly']).withMessage('Invalid billing cycle')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(createResponse.error(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      errors.array()
    ));
  }

  const { 
    member_id, 
    credit_limit, 
    outstanding_balance = 0,
    interest_rate = 2.5, 
    billing_cycle = 'monthly',
    status = 'Active'
  } = req.body;

  try {
    // Check if member exists
    const member = await Member.findById(member_id);
    if (!member) {
      return res.status(404).json(createResponse.error('Member not found', 404));
    }

    // Generate loan number
    const loanNumber = `POSTCR${Date.now()}`;
    
    // Calculate due date based on billing cycle
    const dueDate = new Date();
    if (billing_cycle === 'monthly') {
      dueDate.setMonth(dueDate.getMonth() + 1);
    } else if (billing_cycle === 'quarterly') {
      dueDate.setMonth(dueDate.getMonth() + 3);
    } else if (billing_cycle === 'yearly') {
      dueDate.setFullYear(dueDate.getFullYear() + 1);
    }

    // Create new postpaid loan
    const newLoan = new PostpaidLoan({
      loan_number: loanNumber,
      member_id: member_id,
      principal_amount: credit_limit,
      interest_rate: interest_rate,
      outstanding_balance: outstanding_balance,
      disbursed_date: new Date(),
      due_date: dueDate,
      status: status
    });

    await newLoan.save();

    logger.info(`Postpaid loan ${loanNumber} created by user ${req.user.id}`);

    res.status(201).json(createResponse.success({
      id: newLoan._id,
      loan_number: newLoan.loan_number,
      member_id: newLoan.member_id,
      credit_limit: credit_limit,
      outstanding_balance: newLoan.outstanding_balance,
      status: newLoan.status
    }, 'Postpaid loan created successfully'));
  } catch (error) {
    logger.error('Error creating postpaid loan:', error);
    throw error;
  }
}));

// @route   GET /api/v1/loans/postpaid/:id
// @desc    Get a specific postpaid loan
// @access  Private (Admin/Manager)
router.get('/postpaid/:id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;

  try {
    const loan = await PostpaidLoan.findById(id)
      .populate('member_id', 'customer_name account_number phone address');

    if (!loan) {
      return res.status(404).json(createResponse.error('Postpaid loan not found', 404));
    }

    const formattedLoan = {
      id: loan._id,
      loan_number: loan.loan_number,
      member: loan.member_id,
      principal_amount: loan.principal_amount,
      interest_rate: loan.interest_rate,
      outstanding_balance: loan.outstanding_balance,
      disbursed_date: loan.disbursed_date,
      due_date: loan.due_date,
      status: loan.status,
      created_at: loan.createdAt
    };

    res.json(createResponse.success(formattedLoan, 'Postpaid loan retrieved successfully'));
  } catch (error) {
    logger.error('Error fetching postpaid loan:', error);
    throw error;
  }
}));

// @route   PUT /api/v1/loans/postpaid/:id
// @desc    Update a postpaid loan (e.g., boost credit limit)
// @access  Private (Admin/Manager)
router.put('/postpaid/:id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { credit_limit, outstanding_balance, status, interest_rate } = req.body;

  try {
    const loan = await PostpaidLoan.findById(id);
    if (!loan) {
      return res.status(404).json(createResponse.error('Postpaid loan not found', 404));
    }

    // Update fields if provided
    if (credit_limit !== undefined) loan.principal_amount = credit_limit;
    if (outstanding_balance !== undefined) loan.outstanding_balance = outstanding_balance;
    if (status) loan.status = status;
    if (interest_rate !== undefined) loan.interest_rate = interest_rate;

    await loan.save();

    logger.info(`Postpaid loan ${id} updated by user ${req.user.id}`);

    res.json(createResponse.success({
      id: loan._id,
      loan_number: loan.loan_number,
      credit_limit: loan.principal_amount,
      outstanding_balance: loan.outstanding_balance,
      status: loan.status
    }, 'Postpaid loan updated successfully'));
  } catch (error) {
    logger.error('Error updating postpaid loan:', error);
    throw error;
  }
}));

// @route   POST /api/v1/loans/postpaid/:id/settle
// @desc    Settle a postpaid loan
// @access  Private (Admin/Manager)
router.post('/postpaid/:id/settle', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;

  try {
    const loan = await PostpaidLoan.findById(id);
    if (!loan) {
      return res.status(404).json(createResponse.error('Postpaid loan not found', 404));
    }

    if (amount < loan.outstanding_balance) {
      loan.outstanding_balance -= amount;
    } else {
      loan.outstanding_balance = 0;
      loan.status = 'Closed';
    }

    await loan.save();

    logger.info(`Postpaid loan ${id} settled with amount ${amount} by user ${req.user.id}`);

    res.json(createResponse.success({
      id: loan._id,
      outstanding_balance: loan.outstanding_balance,
      status: loan.status
    }, 'Postpaid loan settlement successful'));
  } catch (error) {
    logger.error('Error settling postpaid loan:', error);
    throw error;
  }
}));

module.exports = router;
