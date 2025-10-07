const express = require('express');
const Account = require('../models/Account');
const EMILoan = require('../models/EMILoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const Expense = require('../models/Expense');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/reports/dashboard - Get dashboard statistics
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const totalAccounts = await Account.countDocuments({ status: 'Active' });
    const totalRD = await Account.aggregate([
      { $match: { status: 'Active' } },
      { $group: { _id: null, total: { $sum: '$rdBalance' } } }
    ]);
    const totalRDValue = totalRD[0]?.total || 0;

    const outstandingEMILoans = await EMILoan.aggregate([
      { $match: { status: 'Active' } },
      { $group: { _id: null, total: { $sum: '$remainingBalance' } } }
    ]);
    const emiOutstanding = outstandingEMILoans[0]?.total || 0;

    const outstandingPostpaidLoans = await PostpaidLoan.aggregate([
      { $match: { status: 'Active' } },
      { $group: { _id: null, total: { $sum: '$principal' } } }
    ]);
    const postpaidOutstanding = outstandingPostpaidLoans[0]?.total || 0;

    const totalInterest = await Transaction.aggregate([
      { $match: { type: 'Credit', category: { $in: ['DEPOSIT_RD', 'LOAN_PAYMENT'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const interestCollected = totalInterest[0]?.total || 0;

    const totalExpenses = await Expense.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const expensesTotal = totalExpenses[0]?.total || 0;

    const availableCapital = totalRDValue - emiOutstanding - postpaidOutstanding;
    const netProfit = interestCollected - expensesTotal;

    res.json({
      success: true,
      stats: {
        totalAccounts,
        totalRD: totalRDValue,
        totalLoans: emiOutstanding,
        totalLoansDisbursed: emiOutstanding, // Simplified
        totalPostpaidLoans: postpaidOutstanding,
        availableCapital,
        totalInterest: interestCollected,
        totalExpenses: expensesTotal,
        netProfit,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/reports/dues/:year/:month - Get dues report for specific month
router.get('/dues/:year/:month', authenticateToken, async (req, res) => {
  try {
    const { year, month } = req.params;
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0);

    // Get accounts with monthly payments
    const accounts = await Account.find({ status: 'Active' });
    const report = {
      period: `${year}-${month.padStart(2, '0')}`,
      accounts: [],
      totals: { totalDue: 0, totalCollected: 0, totalNetDue: 0 },
    };

    for (const account of accounts) {
      const monthlyPayment = account.installment;
      const collected = account.monthlyPayments.get(`${year}-${month.padStart(2, '0')}`) || 0;
      const netDue = monthlyPayment - collected;

      report.accounts.push({
        accNumber: account.accNumber,
        customerName: account.customerName,
        totalDue: monthlyPayment,
        collected,
        netDue,
        status: collected >= monthlyPayment ? 'Paid' : collected > 0 ? 'Partially Paid' : 'Pending',
      });

      report.totals.totalDue += monthlyPayment;
      report.totals.totalCollected += collected;
      report.totals.totalNetDue += netDue;
    }

    res.json({ success: true, report });
  } catch (error) {
    console.error('Error fetching dues report:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/reports/financial/:type - Generate financial reports
router.get('/financial/:type', authenticateToken, async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate } = req.query;

    if (type === 'balance-sheet') {
      const totalRD = await Account.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$rdBalance' } } }
      ]);
      const totalRDValue = totalRD[0]?.total || 0;

      const outstandingEMILoans = await EMILoan.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$remainingBalance' } } }
      ]);
      const emiOutstanding = outstandingEMILoans[0]?.total || 0;

      const totalInterest = await Transaction.aggregate([
        { $match: { type: 'Credit', category: { $in: ['DEPOSIT_RD', 'LOAN_PAYMENT'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      const interestTotal = totalInterest[0]?.total || 0;

      const report = {
        type: 'balance-sheet',
        asOfDate: new Date().toISOString(),
        liabilities: {
          memberDeposits: totalRDValue,
          profitAndLoss: interestTotal,
          total: totalRDValue + interestTotal,
        },
        assets: {
          loansOutstanding: emiOutstanding,
          cashAndBank: totalRDValue - emiOutstanding,
          total: totalRDValue,
        },
      };

      res.json({ success: true, report });
    } else if (type === 'pnl') {
      const totalInterest = await Transaction.aggregate([
        { $match: { type: 'Credit', category: { $in: ['DEPOSIT_RD', 'LOAN_PAYMENT'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      const income = totalInterest[0]?.total || 0;

      const totalExpenses = await Expense.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      const expenses = totalExpenses[0]?.total || 0;

      const report = {
        type: 'pnl',
        period: { startDate, endDate },
        income: { totalInterest: income },
        expenses: { totalExpenses: expenses },
        netProfit: income - expenses,
      };

      res.json({ success: true, report });
    } else {
      res.status(400).json({ success: false, error: 'Invalid report type' });
    }
  } catch (error) {
    console.error('Error fetching financial report:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
