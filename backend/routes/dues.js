const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const MonthlyDues = require('../models/MonthlyDues');
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const SocietySettings = require('../models/SocietySettings');
const Transaction = require('../models/Transaction');

const router = express.Router();

// @route   GET /api/v1/dues
// @desc    Get monthly dues for all members
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  const { month, year, status = 'all', page = 1, limit = 50 } = req.query;
  
  try {
    const currentDate = new Date();
    const duesMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const duesYear = year ? parseInt(year) : currentDate.getFullYear();

    // Build MongoDB query filters
    const query = { 
      due_month: duesMonth, 
      due_year: duesYear 
    };
    if (status !== 'all') {
      query.status = status;
    }

    // Build sort object
    const sort = { customer_name: 1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get monthly dues with aggregation to include member data
    const dues = await MonthlyDues.aggregate([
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
    const totalCount = await MonthlyDues.countDocuments(query);

    // Format response data
    const formattedData = dues.map(due => ({
      id: due._id,
      member_id: due.member_id,
      customer_name: due.customer_name,
      account_number: due.account_number,
      phone: due.phone,
      rd_installment: due.rd_installment,
      emi_amount: due.emi_amount,
      postpaid_interest: due.postpaid_interest,
      penalty_amount: due.penalty_amount,
      total_due: due.total_due,
      amount_collected: due.amount_collected,
      net_due: due.net_due,
      due_date: due.due_date,
      status: due.status,
      created_at: due.createdAt,
      updated_at: due.updatedAt
    }));

    // Calculate summary
    const summary = {
      total_members: formattedData.length,
      total_due: formattedData.reduce((sum, due) => sum + due.total_due, 0),
      total_collected: formattedData.reduce((sum, due) => sum + due.amount_collected, 0),
      total_pending: formattedData.reduce((sum, due) => sum + due.net_due, 0),
      paid_count: formattedData.filter(due => due.status === 'Paid').length,
      partially_paid_count: formattedData.filter(due => due.status === 'Partially Paid').length,
      pending_count: formattedData.filter(due => due.status === 'Pending').length
    };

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

    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    logger.info(`Monthly dues list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Monthly dues retrieved successfully', pagination, {
      month: months[duesMonth - 1],
      year: duesYear,
      summary
    }));
  } catch (error) {
    logger.error('Error fetching monthly dues:', error);
    res.status(500).json(createResponse.error('Failed to retrieve monthly dues'));
  }
}));

// @route   POST /api/v1/dues/calculate
// @desc    Calculate and generate monthly dues for all active members
// @access  Private (Admin/Manager)
router.post('/calculate', managerOrAdmin, [
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1-12'),
  body('year').isInt({ min: 2020 }).withMessage('Invalid year'),
  body('account_numbers').optional().isArray().withMessage('Account numbers must be an array')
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

  const { month, year, account_numbers } = req.body;
  const dueDate = new Date(year, month - 1, 10); // Due on 10th of the month

  // Get active members (filter by account numbers if provided) using MongoDB
  const memberQuery = { status: 'Active' };
  if (account_numbers && account_numbers.length > 0) {
    memberQuery.account_number = { $in: account_numbers };
  }

  const members = await Member.aggregate([
    { $match: memberQuery },
    {
      $lookup: {
        from: 'rdaccounts',
        localField: '_id',
        foreignField: 'member_id',
        as: 'rd_account'
      }
    },
    {
      $addFields: {
        monthly_installment: { $arrayElemAt: ['$rd_account.monthly_installment', 0] },
        rd_balance: { $arrayElemAt: ['$rd_account.balance', 0] }
      }
    },
    {
      $project: {
        customer_name: 1,
        account_number: 1,
        monthly_installment: 1,
        rd_balance: 1
      }
    }
  ]);

  if (members.length === 0) {
    throw new ApiError('No active members found', 404, 'NO_MEMBERS_FOUND');
  }

  // Get society settings for penalty calculation using MongoDB
  const penaltySetting = await SocietySettings.findOne({ setting_key: 'penalty_amount' });
  const penaltyAmount = penaltySetting ? parseFloat(penaltySetting.setting_value) : 100;

  const generatedDues = [];
  let totalDueAmount = 0;

  // Start MongoDB transaction
  const session = await mongoose.startSession();
  
  try {
    await session.withTransaction(async () => {
      for (const member of members) {
        // Check if dues already exist for this member and month using MongoDB
        const existingDues = await MonthlyDues.findOne({
          member_id: member._id,
          due_month: month,
          due_year: year
        }).session(session);

        if (existingDues) {
          continue; // Skip if dues already exist
        }

        // Calculate RD installment
        const rdInstallment = parseFloat(member.monthly_installment || 0);

        // Get active EMI loans using MongoDB aggregation
        const emiResult = await EmiLoan.aggregate([
          { $match: { member_id: member._id, status: 'Active' } },
          { $group: { _id: null, total_emi: { $sum: '$monthly_emi' } } }
        ]).session(session);
        const emiAmount = parseFloat(emiResult[0]?.total_emi || 0);

        // Get active postpaid loans (2.5% monthly interest) using MongoDB aggregation
        const postpaidResult = await PostpaidLoan.aggregate([
          { $match: { member_id: member._id, status: 'Active' } },
          { $group: { _id: null, total_interest: { $sum: { $multiply: ['$principal_amount', 0.025] } } } }
        ]).session(session);
        const postpaidInterest = parseFloat(postpaidResult[0]?.total_interest || 0);

        // Check for previous month's unpaid dues (for penalty calculation)
        const prevMonth = month === 1 ? 12 : month - 1;
        const prevYear = month === 1 ? year - 1 : year;
        
        const prevDues = await MonthlyDues.findOne({
          member_id: member._id,
          due_month: prevMonth,
          due_year: prevYear,
          status: { $ne: 'Paid' }
        }).session(session);

        const penalty = (prevDues && parseFloat(prevDues.net_due) > 0) ? penaltyAmount : 0;

        // Calculate total due
        const totalDue = rdInstallment + emiAmount + postpaidInterest + penalty;

        if (totalDue > 0) {
          const newDue = new MonthlyDues({
            member_id: member._id,
            due_month: month,
            due_year: year,
            due_date: dueDate,
            rd_installment: rdInstallment,
            emi_amount: emiAmount,
            postpaid_interest: postpaidInterest,
            penalty_amount: penalty,
            total_due: totalDue,
            amount_collected: 0,
            net_due: totalDue,
            status: 'Pending'
          });

          await newDue.save({ session });

          generatedDues.push({
            dueId: newDue._id,
            memberName: member.customer_name,
            accountNumber: member.account_number,
            rdInstallment,
            emiAmount,
            postpaidInterest,
            penalty,
            totalDue
          });

          totalDueAmount += totalDue;
        }
      }
    });

    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    logger.info(`Monthly dues calculated for ${months[month - 1]} ${year}`, {
      userId: req.user.id,
      month,
      year,
      generatedCount: generatedDues.length,
      totalAmount: totalDueAmount
    });

    res.status(201).json(createResponse.success({
      month: months[month - 1],
      year,
      generated_dues: generatedDues,
      summary: {
        total_members: generatedDues.length,
        total_due_amount: totalDueAmount
      }
    }, 'Monthly dues calculated successfully'));

  } catch (error) {
    throw error;
  } finally {
    await session.endSession();
  }
}));

// @route   PUT /api/v1/dues/:id/collect
// @desc    Record payment collection for monthly dues
// @access  Private (Admin/Manager)
router.put('/:id/collect', managerOrAdmin, [
  body('amount_collected').isNumeric().withMessage('Amount collected must be a number'),
  body('payment_method').isIn(['Cash', 'Bank Transfer', 'Cheque', 'UPI']).withMessage('Invalid payment method'),
  body('collection_date').optional().isISO8601().withMessage('Invalid date format')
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
  const { 
    amount_collected, 
    payment_method = 'Cash', 
    collection_date = new Date().toISOString().split('T')[0],
    remarks 
  } = req.body;

  const collectionAmount = parseFloat(amount_collected);

  if (collectionAmount <= 0) {
    throw new ApiError('Collection amount must be greater than zero', 400, 'INVALID_AMOUNT');
  }

  // Get due details using MongoDB
  const due = await MonthlyDues.findById(id).populate('member_id', 'customer_name account_number');
  
  if (!due) {
    throw new ApiError('Monthly due not found', 404, 'DUE_NOT_FOUND');
  }

  const previouslyCollected = parseFloat(due.amount_collected);
  const totalDue = parseFloat(due.total_due);
  const newTotalCollected = previouslyCollected + collectionAmount;

  if (newTotalCollected > totalDue) {
    throw new ApiError('Collection amount exceeds total due', 400, 'EXCESS_COLLECTION');
  }

  // Start MongoDB transaction
  const session = await mongoose.startSession();
  
  try {
    await session.withTransaction(async () => {
      // Update monthly dues
      const newNetDue = totalDue - newTotalCollected;
      let newStatus = 'Pending';
      
      if (newNetDue === 0) {
        newStatus = 'Paid';
      } else if (newTotalCollected > 0) {
        newStatus = 'Partially Paid';
      }

      due.amount_collected = newTotalCollected;
      due.net_due = newNetDue;
      due.status = newStatus;
      await due.save({ session });

      // Create transaction record
      const transactionNumber = `TXN${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      const newTransaction = new Transaction({
        transaction_number: transactionNumber,
        member_id: due.member_id._id,
        reference_type: 'MONTHLY_DUES',
        reference_id: id,
        transaction_type: 'CREDIT',
        amount: collectionAmount,
        description: `Monthly Dues Collection - ${due.due_month}/${due.due_year}`,
        payment_method: payment_method,
        transaction_date: new Date(collection_date),
        status: 'Completed',
        verified_by: req.user.id
      });

      await newTransaction.save({ session });

      // Update account balances based on payment components
      if (due.rd_installment > 0) {
        const rdPortion = Math.min(collectionAmount, parseFloat(due.rd_installment));
        await RdAccount.findOneAndUpdate(
          { member_id: due.member_id._id },
          { 
            $inc: { 
              balance: rdPortion, 
              total_deposited: rdPortion 
            } 
          },
          { session }
        );
      }

      logger.info(`Dues collection recorded: ${due.member_id.customer_name} - ${collectionAmount}`, {
        userId: req.user.id,
        dueId: id,
        memberId: due.member_id._id,
        amount: collectionAmount,
        newStatus
      });

      res.json(createResponse.success({
        transactionId: newTransaction._id,
        amount_collected: collectionAmount,
        total_collected: newTotalCollected,
        net_due: newNetDue,
        status: newStatus
      }, 'Dues collection recorded successfully'));
    });

  } catch (error) {
    throw error;
  } finally {
    await session.endSession();
  }
}));

// @route   GET /api/v1/dues/member/:member_id
// @desc    Get dues history for a specific member
// @access  Private (Admin/Manager)
router.get('/member/:member_id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { member_id } = req.params;
  const { year } = req.query;

  // Verify member exists using MongoDB
  const member = await Member.findById(member_id).select('customer_name account_number');
  
  if (!member) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  // Get dues history using MongoDB
  const query = { member_id: member_id };
  if (year) {
    query.due_year = parseInt(year);
  }

  const dues = await MonthlyDues.find(query)
    .sort({ due_year: -1, due_month: -1 })
    .lean();

  // Format amounts
  const formattedDues = dues.map(due => ({
    id: due._id,
    due_month: due.due_month,
    due_year: due.due_year,
    rd_installment: parseFloat(due.rd_installment || 0),
    emi_amount: parseFloat(due.emi_amount || 0),
    postpaid_interest: parseFloat(due.postpaid_interest || 0),
    penalty_amount: parseFloat(due.penalty_amount || 0),
    total_due: parseFloat(due.total_due || 0),
    amount_collected: parseFloat(due.amount_collected || 0),
    net_due: parseFloat(due.net_due || 0),
    due_date: due.due_date,
    status: due.status,
    created_at: due.createdAt
  }));

  // Calculate summary
  const summary = {
    total_due: formattedDues.reduce((sum, due) => sum + due.total_due, 0),
    total_collected: formattedDues.reduce((sum, due) => sum + due.amount_collected, 0),
    total_pending: formattedDues.reduce((sum, due) => sum + due.net_due, 0),
    paid_count: formattedDues.filter(due => due.status === 'Paid').length,
    pending_count: formattedDues.filter(due => due.status === 'Pending').length,
    partially_paid_count: formattedDues.filter(due => due.status === 'Partially Paid').length
  };

  res.json(createResponse.success({
    member: {
      id: member_id,
      customer_name: member.customer_name,
      account_number: member.account_number
    },
    dues: formattedDues,
    summary
  }, 'Member dues history retrieved successfully'));
}));

// @route   GET /api/v1/dues/summary
// @desc    Get dues summary for dashboard
// @access  Private (Admin/Manager)
router.get('/summary', managerOrAdmin, asyncHandler(async (req, res) => {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  // Current month summary using MongoDB aggregation
  const currentMonthData = await MonthlyDues.aggregate([
    { $match: { due_month: currentMonth, due_year: currentYear } },
    {
      $group: {
        _id: null,
        total_members: { $sum: 1 },
        total_due: { $sum: '$total_due' },
        total_collected: { $sum: '$amount_collected' },
        total_pending: { $sum: '$net_due' },
        paid_count: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] } },
        pending_count: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        partial_count: { $sum: { $cond: [{ $eq: ['$status', 'Partially Paid'] }, 1, 0] } }
      }
    }
  ]);

  // Previous month summary for comparison
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

  const previousMonthData = await MonthlyDues.aggregate([
    { $match: { due_month: prevMonth, due_year: prevYear } },
    {
      $group: {
        _id: null,
        total_members: { $sum: 1 },
        total_due: { $sum: '$total_due' },
        total_collected: { $sum: '$amount_collected' },
        total_pending: { $sum: '$net_due' }
      }
    }
  ]);

  // Year-to-date summary using MongoDB aggregation
  const ytdData = await MonthlyDues.aggregate([
    { $match: { due_year: currentYear } },
    {
      $group: {
        _id: null,
        total_members: { $sum: 1 },
        total_due: { $sum: '$total_due' },
        total_collected: { $sum: '$amount_collected' },
        total_pending: { $sum: '$net_due' }
      }
    }
  ]);

  // Recent collections using MongoDB aggregation
  const recentCollections = await MonthlyDues.aggregate([
    { $match: { amount_collected: { $gt: 0 } } },
    {
      $lookup: {
        from: 'members',
        localField: 'member_id',
        foreignField: '_id',
        as: 'member'
      }
    },
    { $unwind: '$member' },
    {
      $project: {
        due_month: 1,
        due_year: 1,
        amount_collected: 1,
        updated_at: '$updatedAt',
        customer_name: '$member.customer_name',
        account_number: '$member.account_number'
      }
    },
    { $sort: { updated_at: -1 } },
    { $limit: 10 }
  ]);

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const currentMonthStats = currentMonthData[0] || {};
  const previousMonthStats = previousMonthData[0] || {};
  const ytdStats = ytdData[0] || {};

  res.json(createResponse.success({
    current_month: {
      month: months[currentMonth - 1],
      year: currentYear,
      total_members: currentMonthStats.total_members || 0,
      total_due: parseFloat(currentMonthStats.total_due || 0),
      total_collected: parseFloat(currentMonthStats.total_collected || 0),
      total_pending: parseFloat(currentMonthStats.total_pending || 0),
      paid_count: currentMonthStats.paid_count || 0,
      pending_count: currentMonthStats.pending_count || 0,
      partial_count: currentMonthStats.partial_count || 0
    },
    previous_month: {
      month: months[prevMonth - 1],
      year: prevYear,
      total_members: previousMonthStats.total_members || 0,
      total_due: parseFloat(previousMonthStats.total_due || 0),
      total_collected: parseFloat(previousMonthStats.total_collected || 0),
      total_pending: parseFloat(previousMonthStats.total_pending || 0)
    },
    year_to_date: {
      year: currentYear,
      total_members: ytdStats.total_members || 0,
      total_due: parseFloat(ytdStats.total_due || 0),
      total_collected: parseFloat(ytdStats.total_collected || 0),
      total_pending: parseFloat(ytdStats.total_pending || 0)
    },
    recent_collections: recentCollections.map(col => ({
      due_month: col.due_month,
      due_year: col.due_year,
      amount_collected: parseFloat(col.amount_collected),
      updated_at: col.updated_at,
      customer_name: col.customer_name,
      account_number: col.account_number,
      month_year: `${months[col.due_month - 1]} ${col.due_year}`
    }))
  }, 'Dues summary retrieved successfully'));
}));

module.exports = router;
