const express = require('express');
const PostpaidLoan = require('../models/PostpaidLoan');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate unique postpaid loan ID
const generatePostpaidLoanId = () => `PPLN${Date.now()}`;

// POST /api/loans/postpaid - Create new postpaid loan
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { linkedAccNumber, principal } = req.body;
    const currentMonth = new Date().getMonth() + 1; // 1-12

    if (!linkedAccNumber || !principal) {
      return res.status(400).json({ success: false, error: 'Linked account number and principal are required' });
    }

    // Check March restriction
    if (currentMonth === 3) {
      return res.status(400).json({ success: false, error: 'Postpaid loans cannot be created in March (foreclosure month)' });
    }

    const account = await Account.findOne({ accNumber: linkedAccNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Linked account not found' });
    }

    const ppLoanId = generatePostpaidLoanId();

    const newLoan = new PostpaidLoan({
      ppLoanId,
      customerId: account.customerId,
      linkedAccNumber,
      principal,
      disbursalDate: new Date(),
      status: 'Active',
    });

    await newLoan.save();

    res.json({
      success: true,
      message: 'Postpaid loan created successfully',
      loan: {
        ppLoanId,
        status: 'Active',
        disbursalDate: newLoan.disbursalDate,
      },
    });
  } catch (error) {
    console.error('Error creating postpaid loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/loans/postpaid/:loanId/payment - Pay interest or foreclose
router.post('/:loanId/payment', authenticateToken, async (req, res) => {
  try {
    const { loanId } = req.params;
    const { type } = req.body; // 'interest' or 'foreclosure'
    const currentMonth = new Date().getMonth() + 1;

    const loan = await PostpaidLoan.findOne({ ppLoanId: loanId });
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    if (loan.status !== 'Active') {
      return res.status(400).json({ success: false, error: 'Loan is not active' });
    }

    let amount = 0;
    let description = '';

    if (type === 'interest') {
      if (currentMonth === 3) {
        return res.status(400).json({ success: false, error: 'March requires foreclosure, not interest payment' });
      }
      amount = loan.principal * 0.025; // 2.5% monthly interest
      description = `Postpaid Interest Payment - ${loan.ppLoanId}`;
    } else if (type === 'foreclosure') {
      if (currentMonth !== 3) {
        return res.status(400).json({ success: false, error: 'Foreclosure is only allowed in March' });
      }
      amount = loan.principal; // Full principal for foreclosure
      description = `Postpaid Loan Foreclosure - ${loan.ppLoanId}`;
      loan.status = 'Foreclosed';
    } else {
      return res.status(400).json({ success: false, error: 'Invalid payment type' });
    }

    // Record transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber: loan.linkedAccNumber,
      type: 'Debit',
      amount,
      description,
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode: 'Cash', // Default, can be updated
      category: 'POSTPAID_PAYMENT',
      details: { loanId, type, category: 'POSTPAID_PAYMENT' },
    });
    await transaction.save();

    // Update loan
    if (type === 'foreclosure') {
      await loan.save();
    }

    res.json({
      success: true,
      message: type === 'interest' ? 'Interest payment recorded successfully' : 'Loan foreclosed successfully',
      amount,
    });
  } catch (error) {
    console.error('Error processing postpaid payment:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
