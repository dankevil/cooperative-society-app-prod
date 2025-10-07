const express = require('express');
const { createResponse, asyncHandler } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

// Import MongoDB models
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const LoanApplication = require('../models/LoanApplication');
const PaymentSubmission = require('../models/PaymentSubmission');
const Expense = require('../models/Expense');
const MonthlyDues = require('../models/MonthlyDues');

const router = express.Router();

// @route   GET /api/v1/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private (Admin/Manager)
router.get('/stats', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    // Get comprehensive dashboard statistics using MongoDB aggregation
    const [
      totalAccounts,
      activeAccounts,
      totalRDBalance,
      emiLoansOutstanding,
      postpaidLoansOutstanding,
      totalLoansDisbursed,
      interestCollected,
      totalExpenses,
      pendingLoanApplications,
      pendingPaymentVerifications,
      overduePayments,
      recentActivities,
      pendingItems
    ] = await Promise.all([
      // Total accounts count
      Member.countDocuments(),
      
      // Active accounts count
      Member.countDocuments({ status: 'Active' }),
      
      // Total RD balance
      RdAccount.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$balance' } } }
      ]).then(result => result[0]?.total || 0),
      
      // EMI loans outstanding
      EmiLoan.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$outstanding_balance' } } }
      ]).then(result => result[0]?.total || 0),
      
      // Postpaid loans outstanding
      PostpaidLoan.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$outstanding_balance' } } }
      ]).then(result => result[0]?.total || 0),
      
      // Total loans disbursed
      EmiLoan.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$disbursed_amount' } } }
      ]).then(result => result[0]?.total || 0),
      
      // Interest collected
      Transaction.aggregate([
        { $match: { reference_type: 'INTEREST', status: 'Completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]).then(result => result[0]?.total || 0),
      
      // Total expenses
      Expense.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]).then(result => result[0]?.total || 0),
      
      // Pending loan applications
      LoanApplication.countDocuments({ status: 'Pending' }),
      
      // Pending payment verifications
      PaymentSubmission.countDocuments({ status: 'Submitted' }),
      
      // Overdue payments
      MonthlyDues.countDocuments({ 
        status: { $in: ['Pending', 'Partially Paid'] },
        due_date: { $lt: new Date() }
      }),
      
      // Recent activities
      Transaction.find({ status: 'Completed' })
        .populate('member_id', 'customer_name')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      
      // Pending items for admin action
      Promise.all([
        // Pending loan applications
        LoanApplication.find({ status: 'Pending' })
          .populate('member_id', 'customer_name')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
        
        // Pending payment verifications
        PaymentSubmission.aggregate([
          { $match: { status: 'Submitted' } },
          { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$amount' } } }
        ]),
        
        // Overdue payments
        MonthlyDues.aggregate([
          { $match: { 
            status: { $in: ['Pending', 'Partially Paid'] },
            due_date: { $lt: new Date() }
          }},
          { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$net_due' } } }
        ])
      ])
    ]);

    // Calculate available capital
    const availableCapital = totalRDBalance - emiLoansOutstanding - postpaidLoansOutstanding;
    
    // Calculate net profit
    const netProfit = interestCollected - totalExpenses;

    // Process recent activities
    const processedActivities = recentActivities.map(activity => ({
      id: activity._id,
      type: getActivityType(activity.reference_type),
      description: activity.description || `${activity.reference_type.replace('_', ' ')} - ${activity.member_id?.customer_name || 'Unknown'}`,
      timestamp: formatTimeAgo(activity.createdAt),
      amount: activity.amount,
      customerName: activity.member_id?.customer_name
    }));

    // Process pending items
    const processedPendingItems = [];
    
    // Add pending loan applications
    pendingItems[0].forEach(application => {
      processedPendingItems.push({
        id: application._id,
        type: 'loan_application',
        title: `Loan Application Review - ₹${application.amount.toLocaleString()}`,
        description: `₹${application.amount.toLocaleString()} loan application from ${application.member_id?.customer_name || 'Unknown'} pending review`,
        priority: application.amount > 100000 ? 'high' : application.amount > 50000 ? 'medium' : 'low'
      });
    });

    // Add pending payment verifications
    if (pendingItems[1][0]?.count > 0) {
      processedPendingItems.push({
        id: 'payment_verification',
        type: 'payment_verification',
        title: `Payment Verification - ${pendingItems[1][0].count} payments`,
        description: `${pendingItems[1][0].count} payments awaiting verification totaling ₹${pendingItems[1][0].total.toLocaleString()}`,
        priority: 'medium'
      });
    }

    // Add overdue payments
    if (pendingItems[2][0]?.count > 0) {
      processedPendingItems.push({
        id: 'overdue_payment',
        type: 'overdue_payment',
        title: `Overdue Payments - ${pendingItems[2][0].count} accounts`,
        description: `${pendingItems[2][0].count} accounts have overdue payments totaling ₹${pendingItems[2][0].total.toLocaleString()}`,
        priority: 'high'
      });
    }

  // Get monthly trends for charts
    const monthlyTrends = await Transaction.aggregate([
      {
        $match: {
          transaction_date: { $gte: new Date(Date.now() - 12 * 30 * 24 * 60 * 60 * 1000) },
          status: 'Completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$transaction_date' },
            month: { $month: '$transaction_date' },
            reference_type: '$reference_type'
          },
          total_amount: { $sum: '$amount' },
          transaction_count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } }
    ]);

  // Process trends data for frontend consumption
  const processedTrends = {
    deposits: [],
    loans: [],
    accounts: []
  };

  // Group trends by type and calculate month-over-month changes
  const trendsByMonth = {};
  monthlyTrends.forEach(trend => {
      const key = `${trend._id.year}-${trend._id.month.toString().padStart(2, '0')}`;
    if (!trendsByMonth[key]) {
      trendsByMonth[key] = {
        deposits: 0,
        loans: 0,
        other: 0
      };
    }

      if (trend._id.reference_type === 'RD_DEPOSIT') {
      trendsByMonth[key].deposits += trend.total_amount;
      } else if (trend._id.reference_type === 'LOAN_DISBURSEMENT') {
      trendsByMonth[key].loans += trend.total_amount;
    }
  });

  // Convert to array format with change calculations
  const periods = Object.keys(trendsByMonth).sort();
  periods.forEach((period, index) => {
    const data = trendsByMonth[period];
    const prevData = index > 0 ? trendsByMonth[periods[index - 1]] : null;
    
    const depositChange = prevData ? data.deposits - prevData.deposits : 0;
    const loanChange = prevData ? data.loans - prevData.loans : 0;
    
    processedTrends.deposits.push({
      date: period + '-01',
      value: data.deposits,
      change: depositChange,
      changePercent: prevData && prevData.deposits > 0 ? (depositChange / prevData.deposits * 100).toFixed(1) : 0
    });
    
    processedTrends.loans.push({
      date: period + '-01',
      value: data.loans,
      change: loanChange,
      changePercent: prevData && prevData.loans > 0 ? (loanChange / prevData.loans * 100).toFixed(1) : 0
    });
  });

  // Combine all statistics
  const dashboardData = {
    // Core metrics
      totalAccounts,
      activeAccounts,
      totalRDBalance,
      loansOutstanding: emiLoansOutstanding + postpaidLoansOutstanding,
      totalLoansDisbursed,
      postpaidLoansOutstanding,
      availableCapital,
      interestCollected,
      totalExpenses,
      netProfit,
    
    // Pending items count
      pendingApprovals: pendingLoanApplications,
      overduePayments,
    
    // Recent activities with formatted timestamps
      recentActivities: processedActivities,
    
    // Pending items for action
      pendingItems: processedPendingItems,
    
    // Trends data for charts
    trends: processedTrends
  };

  logger.info(`Dashboard stats requested by user ${req.user.id}`);

  res.json(createResponse.success(dashboardData, 'Dashboard statistics retrieved successfully'));
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json(createResponse.error('Failed to retrieve dashboard statistics'));
  }
}));

// @route   GET /api/v1/dashboard/summary/:period
// @desc    Get dashboard summary for specific period
// @access  Private (Admin/Manager)
router.get('/summary/:period', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    const { period } = req.params; // 'today', 'week', 'month', 'year'
    
    let dateFilter = {};
    let periodName = '';
    
    const now = new Date();
    switch (period) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        dateFilter = { transaction_date: { $gte: today } };
        periodName = 'Today';
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFilter = { transaction_date: { $gte: weekAgo } };
        periodName = 'This Week';
        break;
      case 'month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        dateFilter = { transaction_date: { $gte: monthStart } };
        periodName = 'This Month';
        break;
      case 'year':
        const yearStart = new Date(now.getFullYear(), 0, 1);
        dateFilter = { transaction_date: { $gte: yearStart } };
        periodName = 'This Year';
        break;
      default:
        const defaultYearStart = new Date(now.getFullYear(), 0, 1);
        dateFilter = { transaction_date: { $gte: defaultYearStart } };
        periodName = 'This Year';
    }

    // Get transaction summary for the period
    const summary = await Transaction.aggregate([
      {
        $match: {
          ...dateFilter,
          status: 'Completed'
        }
      },
      {
        $group: {
          _id: null,
          total_deposits: {
            $sum: {
              $cond: [{ $eq: ['$reference_type', 'RD_DEPOSIT'] }, '$amount', 0]
            }
          },
          total_payments: {
            $sum: {
              $cond: [
                { $in: ['$reference_type', ['EMI_PAYMENT', 'POSTPAID_PAYMENT']] },
                '$amount',
                0
              ]
            }
          },
          total_disbursements: {
            $sum: {
              $cond: [{ $eq: ['$reference_type', 'LOAN_DISBURSEMENT'] }, '$amount', 0]
            }
          },
          total_interest: {
            $sum: {
              $cond: [{ $eq: ['$reference_type', 'INTEREST'] }, '$amount', 0]
            }
          },
          active_depositors: {
            $addToSet: {
              $cond: [{ $eq: ['$reference_type', 'RD_DEPOSIT'] }, '$member_id', null]
            }
          },
          total_transactions: { $sum: 1 }
        }
      }
    ]);

    // Get new accounts in period
    const memberDateFilter = {};
    switch (period) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        memberDateFilter.opened_date = { $gte: today };
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        memberDateFilter.opened_date = { $gte: weekAgo };
        break;
      case 'month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        memberDateFilter.opened_date = { $gte: monthStart };
        break;
      case 'year':
        const yearStart = new Date(now.getFullYear(), 0, 1);
        memberDateFilter.opened_date = { $gte: yearStart };
        break;
    }

    const newAccounts = await Member.countDocuments(memberDateFilter);

    // Get expenses for period
    const expenseDateFilter = {};
    switch (period) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        expenseDateFilter.date = { $gte: today };
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        expenseDateFilter.date = { $gte: weekAgo };
        break;
      case 'month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        expenseDateFilter.date = { $gte: monthStart };
        break;
      case 'year':
        const yearStart = new Date(now.getFullYear(), 0, 1);
        expenseDateFilter.date = { $gte: yearStart };
        break;
    }

    const expenses = await Expense.aggregate([
      {
        $match: expenseDateFilter
      },
      {
        $group: {
          _id: null,
          total_expenses: { $sum: '$amount' }
        }
      }
    ]);

    const summaryData = {
      period: periodName,
      totalDeposits: summary[0]?.total_deposits || 0,
      totalPayments: summary[0]?.total_payments || 0,
      totalDisbursements: summary[0]?.total_disbursements || 0,
      totalInterest: summary[0]?.total_interest || 0,
      totalExpenses: expenses[0]?.total_expenses || 0,
      newAccounts,
      activeDepositors: summary[0]?.active_depositors?.filter(id => id !== null).length || 0,
      totalTransactions: summary[0]?.total_transactions || 0,
      netIncome: (summary[0]?.total_interest || 0) - (expenses[0]?.total_expenses || 0)
    };

    res.json(createResponse.success(summaryData, `${periodName} summary retrieved successfully`));
  } catch (error) {
    logger.error('Dashboard summary error:', error);
    res.status(500).json(createResponse.error('Failed to retrieve dashboard summary'));
  }
}));

// @route   GET /api/v1/dashboard/alerts
// @desc    Get system alerts and notifications
// @access  Private (Admin/Manager)
router.get('/alerts', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    const alerts = [];

    // Check for overdue payments
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const overduePayments = await MonthlyDues.aggregate([
      {
        $match: {
          status: { $in: ['Pending', 'Partially Paid'] },
          due_date: { $lt: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          amount: { $sum: '$net_due' }
        }
      }
    ]);

    if (overduePayments[0]?.count > 0) {
      alerts.push({
        type: 'overdue_payments',
        severity: 'High Priority',
        message: `${overduePayments[0].count} accounts have overdue payments`,
        count: overduePayments[0].count,
        amount: overduePayments[0].amount
      });
    }

    // Check for pending approvals older than 3 days
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const pendingApprovals = await LoanApplication.aggregate([
      {
        $match: {
          status: 'Pending',
          createdAt: { $lt: threeDaysAgo }
        }
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          amount: { $sum: '$amount' }
        }
      }
    ]);

    if (pendingApprovals[0]?.count > 0) {
      alerts.push({
        type: 'pending_approvals',
        severity: 'Medium Priority',
        message: `${pendingApprovals[0].count} loan applications pending approval`,
        count: pendingApprovals[0].count,
        amount: pendingApprovals[0].amount
      });
    }

    // Check for low capital
    const [totalRDBalance, totalLoansOutstanding] = await Promise.all([
      RdAccount.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$balance' } } }
      ]).then(result => result[0]?.total || 0),
      
      EmiLoan.aggregate([
        { $match: { status: 'Active' } },
        { $group: { _id: null, total: { $sum: '$outstanding_balance' } } }
      ]).then(result => result[0]?.total || 0)
    ]);

    const availableCapital = totalRDBalance - totalLoansOutstanding;
    if (availableCapital < 100000) {
      alerts.push({
        type: 'low_capital',
        severity: 'Medium Priority',
        message: 'Available capital is running low',
        count: 1,
        amount: availableCapital
      });
    }

    res.json(createResponse.success(alerts, 'System alerts retrieved successfully'));
  } catch (error) {
    logger.error('Dashboard alerts error:', error);
    res.status(500).json(createResponse.error('Failed to retrieve system alerts'));
  }
}));

// Helper function to format time ago
function formatTimeAgo(date) {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return new Date(date).toLocaleDateString();
}

// Helper function to get activity type
function getActivityType(referenceType) {
  switch (referenceType) {
    case 'RD_DEPOSIT':
      return 'account';
    case 'EMI_PAYMENT':
    case 'POSTPAID_PAYMENT':
      return 'payment';
    case 'LOAN_DISBURSEMENT':
      return 'loan';
    default:
      return 'transaction';
  }
}

// @route   GET /api/v1/dashboard/targets
// @desc    Get dashboard targets and performance data
// @access  Private (Admin/Manager)
router.get('/targets', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    
    // Get monthly targets data (simplified - in real implementation, would have targets table)
    const monthlyTargets = [];
    const focusAccounts = [];
    
    // Generate monthly targets based on historical data
    for (let month = 1; month <= 12; month++) {
      const monthDate = new Date(currentYear, month - 1, 1);
      
      // Get actual data for the month
      const monthStart = new Date(currentYear, month - 1, 1);
      const monthEnd = new Date(currentYear, month, 0);
      
      const [rdDeposits, loanDisbursements, interestIncome] = await Promise.all([
        Transaction.aggregate([
          {
            $match: {
              reference_type: 'RD_DEPOSIT',
              transaction_date: { $gte: monthStart, $lte: monthEnd }
            }
          },
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' }
            }
          }
        ]).then(result => result[0]?.total || 0),
        
        Transaction.aggregate([
          {
            $match: {
              reference_type: 'LOAN_DISBURSEMENT',
              transaction_date: { $gte: monthStart, $lte: monthEnd }
            }
          },
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' }
            }
          }
        ]).then(result => result[0]?.total || 0),
        
        Transaction.aggregate([
          {
            $match: {
              reference_type: 'INTEREST',
              transaction_date: { $gte: monthStart, $lte: monthEnd }
            }
          },
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' }
            }
          }
        ]).then(result => result[0]?.total || 0)
      ]);
      
      // Calculate targets (simplified logic)
      const rdTarget = Math.max(rdDeposits * 0.9, 3000);
      const loanTarget = Math.max(loanDisbursements * 1.1, 2500);
      const interestTarget = Math.max(interestIncome * 0.95, 1300);
      
      monthlyTargets.push({
        month: monthDate.toLocaleString('default', { month: 'short' }),
        reality: rdDeposits,
        target: rdTarget
      });
      
      if (month === currentDate.getMonth() + 1) {
        focusAccounts.push(
          {
            name: "Recurring Deposits",
            reality: rdDeposits,
            target: rdTarget,
            variance: rdDeposits - rdTarget
          },
          {
            name: "Loan Disbursement",
            reality: loanDisbursements,
            target: loanTarget,
            variance: loanDisbursements - loanTarget
          },
          {
            name: "Interest Income",
            reality: interestIncome,
            target: interestTarget,
            variance: interestIncome - interestTarget
          }
        );
      }
    }
    
    const targetsData = {
      monthlyTargets,
      focusAccounts
    };

    res.json(createResponse.success(targetsData, 'Dashboard targets retrieved successfully'));
  } catch (error) {
    logger.error('Error fetching dashboard targets:', error);
    res.status(500).json(createResponse.error('Failed to retrieve dashboard targets'));
  }
}));

module.exports = router;
