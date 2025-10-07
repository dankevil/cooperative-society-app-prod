const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const PaymentSubmission = require('../models/PaymentSubmission');
const Member = require('../models/Member');
const Transaction = require('../models/Transaction');

const router = express.Router();

// @route   GET /api/v1/payments/submissions
// @desc    Get payment submissions
// @access  Private (Admin/Manager)
router.get('/submissions', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'all' } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status !== 'all') {
      query.status = status;
    }

    // Build sort object
    const sort = { submitted_date: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get payment submissions with aggregation to include member data
    const submissions = await PaymentSubmission.aggregate([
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
    const totalCount = await PaymentSubmission.countDocuments(query);

    // Format response data
    const formattedData = submissions.map(submission => ({
      id: submission._id,
      payment_type: submission.payment_type,
      amount: submission.amount,
      submitted_date: submission.submitted_date,
      status: submission.status,
      bank_details: submission.bank_details,
      customer_name: submission.customer_name,
      account_number: submission.account_number,
      phone: submission.phone,
      created_at: submission.createdAt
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

    logger.info(`Payment submissions list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Payment submissions retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching payment submissions:', error);
    res.status(500).json(createResponse.error('Failed to retrieve payment submissions'));
  }
}));

// @route   POST /api/v1/payments/submissions
// @desc    Submit payment for verification
// @access  Private (Admin/Manager)
router.post('/submissions', managerOrAdmin, [
  body('member_id').notEmpty().withMessage('Member ID is required'),
  body('payment_type').isIn(['RD Installment', 'Loan EMI', 'Postpaid Interest', 'Penalty', 'Other']),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('bank_details').isObject().withMessage('Bank details are required')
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

  const { member_id, payment_type, amount, bank_details, notes } = req.body;

  // Verify member exists using MongoDB
  const member = await Member.findOne({ _id: member_id, status: 'Active' });
  
  if (!member) {
    throw new ApiError('Member not found or inactive', 404, 'MEMBER_NOT_FOUND');
  }

  // Create payment submission using MongoDB
  const newPayment = new PaymentSubmission({
    member_id: member_id,
    payment_type: payment_type,
    amount: parseFloat(amount),
    bank_details: bank_details,
    submitted_date: new Date(),
    status: 'Submitted',
    notes: notes
  });

  await newPayment.save();

  logger.info(`Payment submission ${newPayment._id} created by user ${req.user.id}`);

  res.status(201).json(createResponse.success(
    { paymentId: newPayment._id },
    'Payment submitted for verification'
  ));
}));

// @route   PUT /api/v1/payments/submissions/:id/verify
// @desc    Verify payment submission
// @access  Private (Admin/Manager)
router.put('/submissions/:id/verify', managerOrAdmin, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status = 'Verified', remarks } = req.body;

  if (!['Verified', 'Rejected', 'Flagged'].includes(status)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid status. Must be Verified, Rejected, or Flagged',
      timestamp: new Date().toISOString()
    });
  }

  // Get payment details using MongoDB - don't filter by status to allow re-processing
  const payment = await PaymentSubmission.findById(id);

  if (!payment) {
    throw new ApiError('Payment not found', 404, 'PAYMENT_NOT_FOUND');
  }

  try {
    // Update payment status
    payment.status = status;
    payment.verified_by = req.user.id;
    payment.verified_at = new Date();
    if (status === 'Rejected') {
      payment.rejection_reason = remarks || 'Payment rejected by admin';
    } else if (status === 'Flagged') {
      payment.flag_reason = remarks || 'Payment flagged for review';
    }
    await payment.save();

    // If verified, create transaction record
    if (status === 'Verified') {
      const transactionNumber = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;

      const referenceType = payment.payment_type === 'RD Installment' ? 'RD_DEPOSIT' :
                           payment.payment_type === 'Loan EMI' ? 'EMI_PAYMENT' :
                           payment.payment_type === 'Postpaid Interest' ? 'POSTPAID_PAYMENT' : 'OTHER';

      const newTransaction = new Transaction({
        transaction_number: transactionNumber,
        member_id: payment.member_id,
        reference_type: referenceType,
        transaction_type: 'CREDIT',
        amount: payment.amount,
        description: `${payment.payment_type} - Verified Payment`,
        transaction_date: payment.submitted_date || new Date(),
        status: 'Completed',
        verified_by: req.user.id
      });

      await newTransaction.save();

      // Update payment with transaction reference
      payment.transaction_id = newTransaction._id;
      await payment.save();
    }

    logger.info(`Payment ${id} ${status.toLowerCase()} by user ${req.user.id}`);

    res.json(createResponse.success(null, `Payment ${status.toLowerCase()} successfully`));

  } catch (error) {
    logger.error('Error verifying payment:', error);
    throw error;
  }
}));

// @route   GET /api/v1/payments/verifications
// @desc    Get payment verifications for review
// @access  Private (Admin/Manager)
router.get('/verifications', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'Submitted' } = req.query;

  try {
    // Build MongoDB query filters
    const query = { status: status };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get payment submissions with aggregation to include member data
    const verifications = await PaymentSubmission.aggregate([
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
      { $unwind: '$member' },
      {
        $project: {
          id: '$_id',
          memberName: '$member.customer_name',
          memberId: '$member.account_number',
          amount: 1,
          submittedOn: '$submitted_date',
          method: {
            $switch: {
              branches: [
                { case: { $eq: ['$bank_details.payment_method', 'bank-transfer'] }, then: 'bank-transfer' },
                { case: { $eq: ['$bank_details.payment_method', 'upi'] }, then: 'upi' },
                { case: { $eq: ['$bank_details.payment_method', 'cheque'] }, then: 'cheque' }
              ],
              default: 'bank-transfer'
            }
          },
          reference: {
            $ifNull: ['$bank_details.reference_number', 'N/A']
          },
          status: {
            $switch: {
              branches: [
                { case: { $eq: ['$status', 'Submitted'] }, then: 'pending' },
                { case: { $eq: ['$status', 'Verified'] }, then: 'approved' },
                { case: { $eq: ['$status', 'Rejected'] }, then: 'rejected' },
                { case: { $eq: ['$status', 'Flagged'] }, then: 'flagged' }
              ],
              default: 'pending'
            }
          },
          reviewer: {
            $ifNull: ['$verified_by', null]
          },
          paymentType: 1,
          notes: 1,
          createdAt: '$createdAt'
        }
      },
      { $sort: { submittedOn: -1 } },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    // Get total count for pagination
    const totalCount = await PaymentSubmission.countDocuments(query);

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

    res.json(createResponse.success(verifications, 'Payment verifications retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching payment verifications:', error);
    res.status(500).json(createResponse.error('Failed to retrieve payment verifications'));
  }
}));

module.exports = router;
