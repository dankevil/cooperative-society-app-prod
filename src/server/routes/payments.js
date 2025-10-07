const express = require('express');
const PaymentUpload = require('../models/PaymentUpload');
const Account = require('../models/Account');
const EMILoan = require('../models/EMILoan');
const Transaction = require('../models/Transaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/payments/pending - Get pending payment verifications
router.get('/pending', authenticateToken, async (req, res) => {
  try {
    const pendingPayments = await PaymentUpload.find({ status: 'Pending Verification' })
      .sort({ date: -1 });

    res.json({ success: true, uploads: pendingPayments });
  } catch (error) {
    console.error('Error fetching pending payments:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// PUT /api/payments/:uploadId/approve - Approve payment verification
router.put('/:uploadId/approve', authenticateToken, async (req, res) => {
  try {
    const { uploadId } = req.params;
    const { paymentType } = req.body;

    const payment = await PaymentUpload.findOne({ uploadId });
    if (!payment) {
      return res.status(404).json({ success: false, error: 'Payment not found' });
    }

    if (payment.status !== 'Pending Verification') {
      return res.status(400).json({ success: false, error: 'Payment is not pending' });
    }

    // Process payment based on type
    const account = await Account.findOne({ accNumber: payment.accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    switch (paymentType) {
      case 'DEPOSIT_RD':
        account.rdBalance += payment.amount;
        await account.save();
        break;
      case 'EMI_PAYMENT':
        // Update EMI loan balance (simplified)
        break;
      case 'POSTPAID_PAYMENT':
        // Handle postpaid payment
        break;
      case 'PENALTY':
        // Handle penalty
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid payment type' });
    }

    // Record transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber: payment.accNumber,
      type: 'Credit',
      amount: payment.amount,
      description: `Payment Verification Approved - ${payment.details}`,
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode: 'Online',
      category: paymentType,
      details: { uploadId, category: paymentType },
    });
    await transaction.save();

    // Update payment status
    payment.status = 'Approved';
    payment.verifiedBy = req.user.adminId;
    payment.verificationDate = new Date();
    await payment.save();

    res.json({ success: true, message: 'Payment approved and processed' });
  } catch (error) {
    console.error('Error approving payment:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// PUT /api/payments/:uploadId/reject - Reject payment verification
router.put('/:uploadId/reject', authenticateToken, async (req, res) => {
  try {
    const { uploadId } = req.params;

    const payment = await PaymentUpload.findOne({ uploadId });
    if (!payment) {
      return res.status(404).json({ success: false, error: 'Payment not found' });
    }

    if (payment.status !== 'Pending Verification') {
      return res.status(400).json({ success: false, error: 'Payment is not pending' });
    }

    payment.status = 'Rejected';
    payment.verifiedBy = req.user.adminId;
    payment.verificationDate = new Date();
    await payment.save();

    res.json({ success: true, message: 'Payment rejected' });
  } catch (error) {
    console.error('Error rejecting payment:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
