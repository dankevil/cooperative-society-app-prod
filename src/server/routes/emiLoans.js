const express = require('express');
const EMILoan = require('../models/EMILoan');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate unique loan ID
const generateLoanId = () => `LN${Date.now()}`;

// EMI calculation functions
const calculateEMI = (principal, annualRate, term, type) => {
  const monthlyRate = annualRate / 12 / 100;
  if (type === 'reducing') {
    return principal * monthlyRate * Math.pow(1 + monthlyRate, term) / (Math.pow(1 + monthlyRate, term) - 1);
  } else {
    // Flat rate
    const totalInterest = principal * annualRate / 100 * (term / 12);
    return (principal + totalInterest) / term;
  }
};

const generateAmortizationSchedule = (principal, annualRate, term, type) => {
  const monthlyRate = annualRate / 12 / 100;
  const emi = calculateEMI(principal, annualRate, term, type);
  let balance = principal;
  const schedule = [];

  for (let i = 1; i <= term; i++) {
    let interest = 0;
    let principalPaid = 0;

    if (type === 'reducing') {
      interest = balance * monthlyRate;
      principalPaid = emi - interest;
    } else {
      interest = (principal * annualRate / 100) / 12;
      principalPaid = emi - interest;
    }

    balance -= principalPaid;

    schedule.push({
      month: i,
      dueDate: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      payment: emi,
      principalPaid: principalPaid,
      interestPaid: interest,
      endingBalance: Math.max(balance, 0),
    });
  }

  return schedule;
};

// POST /api/loans/emi - Create new EMI loan application
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { linkedAccNumber, principal, term, interestRate, interestType, purpose, guarantor1, guarantor2 } = req.body;

    if (!linkedAccNumber || !principal || !term || !interestRate || !purpose || !guarantor1 || !guarantor2) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    const account = await Account.findOne({ accNumber: linkedAccNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Linked account not found' });
    }

    const loanId = generateLoanId();
    const emi = calculateEMI(principal, interestRate, term, interestType);

    const newLoan = new EMILoan({
      loanId,
      customerId: account.customerId,
      linkedAccNumber,
      principal,
      interestRate: interestRate / 100, // Store as decimal
      term,
      interestType,
      remainingBalance: principal,
      status: 'Pending Approval',
      applicationDate: new Date(),
      purpose,
      guarantor1,
      guarantor2,
    });

    await newLoan.save();

    res.json({
      success: true,
      message: 'Loan application submitted for approval',
      loan: {
        loanId,
        status: 'Pending Approval',
        emi: Math.round(emi * 100) / 100,
      },
    });
  } catch (error) {
    console.error('Error creating EMI loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/loans/:loanId/approve - Approve loan
router.post('/:loanId/approve', authenticateToken, async (req, res) => {
  try {
    const { loanId } = req.params;

    const loan = await EMILoan.findOne({ loanId });
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    if (loan.status !== 'Pending Approval') {
      return res.status(400).json({ success: false, error: 'Loan is not pending approval' });
    }

    // Record loan disbursal transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber: loan.linkedAccNumber,
      type: 'Credit',
      amount: loan.principal,
      description: `Loan Disbursal - ${loan.loanId}`,
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode: 'System',
      category: 'LOAN_DISBURSAL',
      details: { loanId, category: 'LOAN_DISBURSAL' },
    });
    await transaction.save();

    // Update loan status
    loan.status = 'Active';
    loan.createdDate = new Date();
    await loan.save();

    res.json({
      success: true,
      message: 'Loan approved and disbursed',
      loan: { status: 'Active', createdDate: loan.createdDate },
    });
  } catch (error) {
    console.error('Error approving loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/loans/:loanId/reject - Reject loan
router.post('/:loanId/reject', authenticateToken, async (req, res) => {
  try {
    const { loanId } = req.params;

    const loan = await EMILoan.findOne({ loanId });
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    loan.status = 'Rejected';
    await loan.save();

    res.json({ success: true, message: 'Loan application rejected' });
  } catch (error) {
    console.error('Error rejecting loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/loans/:loanId/amortization - Get amortization schedule
router.get('/:loanId/amortization', authenticateToken, async (req, res) => {
  try {
    const { loanId } = req.params;

    const loan = await EMILoan.findOne({ loanId });
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    const schedule = generateAmortizationSchedule(loan.principal, loan.interestRate * 100, loan.term, loan.interestType);

    res.json({ success: true, schedule });
  } catch (error) {
    console.error('Error fetching amortization schedule:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/loans/:loanId/prepay - Prepay and close loan
router.post('/:loanId/prepay', authenticateToken, async (req, res) => {
  try {
    const { loanId } = req.params;
    const { paymentMode } = req.body;

    const loan = await EMILoan.findOne({ loanId });
    if (!loan) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }

    if (loan.status !== 'Active') {
      return res.status(400).json({ success: false, error: 'Loan is not active' });
    }

    // Calculate final payment (remaining balance + current month interest)
    const currentMonthInterest = loan.remainingBalance * loan.interestRate / 12;
    const finalAmount = loan.remainingBalance + currentMonthInterest;

    // Record prepayment transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber: loan.linkedAccNumber,
      type: 'Debit',
      amount: finalAmount,
      description: `Loan Prepayment - ${loan.loanId}`,
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode,
      category: 'LOAN_PREPAYMENT',
      details: { loanId, category: 'LOAN_PREPAYMENT' },
    });
    await transaction.save();

    // Close loan
    loan.status = 'Paid Off';
    loan.remainingBalance = 0;
    await loan.save();

    res.json({
      success: true,
      message: 'Loan prepaid successfully',
      prepaymentAmount: finalAmount,
    });
  } catch (error) {
    console.error('Error prepaying loan:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
