const express = require('express');
const { query, validationResult } = require('express-validator');
const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

// Import MongoDB models
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const Expense = require('../models/Expense');
const MonthlyDues = require('../models/MonthlyDues');

const router = express.Router();

// Validation rules for dues report
const duesReportValidation = [
  query('month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  query('year')
    .optional()
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be between 2000 and 2100')
];

// @route   GET /api/v1/reports/dues
// @desc    Get monthly dues and collections report
// @access  Private (Admin/Manager)
router.get('/dues', managerOrAdmin, duesReportValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(createResponse.error(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      errors.array()
    ));
  }
  const { month, year } = req.query;

  // Set default values if not provided
  const currentDate = new Date();
  const defaultMonth = (currentDate.getMonth() + 1).toString().padStart(2, '0');
  const defaultYear = currentDate.getFullYear().toString();

  const monthNum = parseInt(month || defaultMonth);
  const yearNum = parseInt(year || defaultYear);

  // Build date range for the month
  const startDate = `${yearNum}-${monthNum.toString().padStart(2, '0')}-01`;
  const endDate = new Date(yearNum, monthNum, 0).toISOString().split('T')[0]; // Last day of month

  try {
    // Get monthly dues data using MongoDB aggregation
    const duesData = await MonthlyDues.aggregate([
      {
        $match: {
          month: monthNum,
          year: yearNum
        }
      },
      {
        $lookup: {
          from: 'members',
          localField: 'member_id',
          foreignField: '_id',
          as: 'member',
          pipeline: [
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
            }
          ]
        }
      },
      {
        $lookup: {
          from: 'transactions',
          localField: 'member_id',
          foreignField: 'member_id',
          as: 'transactions',
          pipeline: [
            {
              $match: {
                transaction_date: {
                  $gte: new Date(startDate),
                  $lte: new Date(endDate)
                },
                status: 'Completed',
                reference_type: {
                  $in: ['RD_DEPOSIT', 'EMI_PAYMENT', 'POSTPAID_PAYMENT', 'PENALTY']
                }
              }
            }
          ]
        }
      },
      {
        $addFields: {
          member: { $arrayElemAt: ['$member', 0] },
          rd_account: { $arrayElemAt: ['$member.rd_account', 0] },
          rd_due: { $ifNull: ['$rd_account.monthly_installment', 0] },
          emi_due: {
            $sum: {
              $map: {
                input: '$transactions',
                as: 'txn',
                in: {
                  $cond: [
                    { $eq: ['$$txn.reference_type', 'EMI_PAYMENT'] },
                    '$$txn.amount',
                    0
                  ]
                }
              }
            }
          },
          postpaid_due: {
            $sum: {
              $map: {
                input: '$transactions',
                as: 'txn',
                in: {
                  $cond: [
                    { $eq: ['$$txn.reference_type', 'POSTPAID_PAYMENT'] },
                    '$$txn.amount',
                    0
                  ]
                }
              }
            }
          },
          penalty_due: {
            $sum: {
              $map: {
                input: '$transactions',
                as: 'txn',
                in: {
                  $cond: [
                    { $eq: ['$$txn.reference_type', 'PENALTY'] },
                    '$$txn.amount',
                    0
                  ]
                }
              }
            }
          },
          collected: {
            $sum: {
              $map: {
                input: '$transactions',
                as: 'txn',
                in: {
                  $cond: [
                    {
                      $in: [
                        '$$txn.reference_type',
                        ['RD_DEPOSIT', 'EMI_PAYMENT', 'POSTPAID_PAYMENT']
                      ]
                    },
                    '$$txn.amount',
                    0
                  ]
                }
              }
            }
          },
          days_overdue: {
            $cond: [
              { $lt: ['$due_date', new Date()] },
              { $divide: [{ $subtract: [new Date(), '$due_date'] }, 86400000] },
              0
            ]
          }
        }
      },
      {
        $addFields: {
          total_due: { $add: ['$rd_due', '$emi_due', '$postpaid_due', '$penalty_due'] },
          net_due: {
            $subtract: [
              { $add: ['$rd_due', '$emi_due', '$postpaid_due', '$penalty_due'] },
              '$collected'
            ]
          }
        }
      },
      {
        $project: {
          id: '$_id',
          account_number: '$member.account_number',
          customer_name: '$member.customer_name',
          mobile: '$member.phone',
          rd_due: '$rd_due',
          emi_due: '$emi_due',
          postpaid_due: '$postpaid_due',
          penalty_due: '$penalty_due',
          collected: '$collected',
          status: '$status',
          due_date: '$due_date',
          days_overdue: '$days_overdue',
          total_due: '$total_due',
          net_due: '$net_due'
        }
      },
      { $sort: { account_number: 1 } }
    ]);

    // Process and format the data
    const processedData = duesData.map(entry => {
      const rdDue = parseFloat(entry.rd_due || 0);
      const emiDue = parseFloat(entry.emi_due || 0);
      const postpaidDue = parseFloat(entry.postpaid_due || 0);
      const penaltyDue = parseFloat(entry.penalty_due || 0);
      const collected = parseFloat(entry.collected || 0);

      const totalDue = rdDue + emiDue + postpaidDue + penaltyDue;
      const netDue = totalDue - collected;

      // Determine status
      let status = entry.status;
      if (entry.days_overdue > 0 && netDue > 0) {
        status = 'Overdue';
      } else if (netDue === 0) {
        status = 'Paid';
      } else if (collected > 0) {
        status = 'Partially Paid';
      } else {
        status = 'Pending';
      }

      return {
        id: entry.id,
        accountNumber: entry.account_number,
        customerName: entry.customer_name,
        mobile: entry.mobile,
        rdDue,
        emiDue,
        postpaidDue,
        penaltyDue,
        totalDue,
        collected,
        netDue,
        status,
        dueDate: entry.due_date,
        daysOverdue: Math.max(0, entry.days_overdue || 0)
      };
    });

    // Calculate summary
    const summary = {
      totalDue: processedData.reduce((sum, entry) => sum + entry.totalDue, 0),
      totalCollected: processedData.reduce((sum, entry) => sum + entry.collected, 0),
      totalPending: processedData.reduce((sum, entry) => sum + entry.netDue, 0),
      totalAccounts: processedData.length,
      paidAccounts: processedData.filter(entry => entry.status === 'Paid').length,
      partiallyPaidAccounts: processedData.filter(entry => entry.status === 'Partially Paid').length,
      pendingAccounts: processedData.filter(entry => entry.status === 'Pending').length,
      overdueAccounts: processedData.filter(entry => entry.status === 'Overdue').length
    };

    const report = {
      month: monthNum,
      year: yearNum,
      period: `${yearNum}-${monthNum.toString().padStart(2, '0')}`,
      summary,
      dues: processedData
    };

    res.json(createResponse.success(report, 'Monthly dues report generated successfully'));
  } catch (error) {
    logger.error('Error generating dues report:', error);
    throw new ApiError('Failed to generate dues report', 500, 'DATABASE_ERROR');
  }
}));

// @route   GET /api/v1/reports/financial
// @desc    Get financial reports
// @access  Private (Admin/Manager)
router.get('/financial', managerOrAdmin, asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;
  
  // Build date filter for MongoDB
  let dateFilter = {};
  if (dateFrom && dateTo) {
    dateFilter.transaction_date = {
      $gte: new Date(dateFrom),
      $lte: new Date(dateTo)
    };
  } else {
    const currentYear = new Date().getFullYear();
    dateFilter.transaction_date = {
      $gte: new Date(currentYear, 0, 1),
      $lte: new Date(currentYear, 11, 31)
    };
  }

  try {
    // Get summary data using MongoDB aggregation
    const summaryData = await Transaction.aggregate([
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
              $cond: [
                { $eq: ['$reference_type', 'RD_DEPOSIT'] },
                '$amount',
                0
              ]
            }
          },
          total_disbursements: {
            $sum: {
              $cond: [
                { $eq: ['$reference_type', 'LOAN_DISBURSEMENT'] },
                '$amount',
                0
              ]
            }
          },
          interest_earned: {
            $sum: {
              $cond: [
                { $eq: ['$reference_type', 'INTEREST'] },
                '$amount',
                0
              ]
            }
          },
          total_transactions: { $sum: 1 }
        }
      }
    ]);

    // Get expenses using MongoDB aggregation
    const expenseData = await Expense.aggregate([
      {
        $match: {
          date: dateFilter.transaction_date,
          status: 'Approved'
        }
      },
      {
        $group: {
          _id: null,
          total_expenses: { $sum: '$amount' }
        }
      }
    ]);

    const summary = summaryData[0] || {};
    const expenses = expenseData[0] || {};

    const report = {
      summary: {
        totalDeposits: summary.total_deposits || 0,
        totalDisbursements: summary.total_disbursements || 0,
        interestEarned: summary.interest_earned || 0,
        totalExpenses: expenses.total_expenses || 0,
        netProfit: (summary.interest_earned || 0) - (expenses.total_expenses || 0),
        totalTransactions: summary.total_transactions || 0
      }
    };

    res.json(createResponse.success(report, 'Financial report generated successfully'));
  } catch (error) {
    logger.error('Error generating financial report:', error);
    res.status(500).json(createResponse.error('Failed to generate financial report'));
  }
}));

// @route   GET /api/v1/reports/audit
// @desc    Get audit reports
// @access  Private (Admin/Manager)
router.get('/audit', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    // Get audit reports from transactions and activities
    const currentDate = new Date();
    const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    
    // Get audit findings from various sources
    const auditFindings = [];
    
    // Check for discrepancies in account balances
    const balanceDiscrepancies = await Transaction.aggregate([
      {
        $match: {
          transaction_date: { $gte: lastMonth },
          reference_type: { $in: ['RD_DEPOSIT', 'WITHDRAWAL'] }
        }
      },
      {
        $group: {
          _id: '$member_id',
          totalDeposits: {
            $sum: {
              $cond: [
                { $eq: ['$reference_type', 'RD_DEPOSIT'] },
                '$amount',
                0
              ]
            }
          },
          totalWithdrawals: {
            $sum: {
              $cond: [
                { $eq: ['$reference_type', 'WITHDRAWAL'] },
                '$amount',
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'rdaccounts',
          localField: '_id',
          foreignField: 'member_id',
          as: 'account'
        }
      },
      {
        $unwind: '$account'
      },
      {
        $addFields: {
          calculatedBalance: { $subtract: ['$totalDeposits', '$totalWithdrawals'] },
          actualBalance: '$account.balance'
        }
      },
      {
        $match: {
          $expr: { $ne: ['$calculatedBalance', '$actualBalance'] }
        }
      }
    ]);

    if (balanceDiscrepancies.length > 0) {
      auditFindings.push({
        id: 'balance-discrepancy',
        category: 'Accounts',
        severity: 'Medium',
        description: `${balanceDiscrepancies.length} accounts have balance discrepancies`,
        impact: 'Affects financial reporting accuracy',
        recommendation: 'Review and reconcile account balances',
        status: 'Open',
        count: balanceDiscrepancies.length
      });
    }

    // Check for missing verification timestamps
    const unverifiedTransactions = await Transaction.countDocuments({
      transaction_date: { $gte: lastMonth },
      verified_at: { $exists: false }
    });

    if (unverifiedTransactions > 0) {
      auditFindings.push({
        id: 'unverified-transactions',
        category: 'Transactions',
        severity: 'Low',
        description: `${unverifiedTransactions} transactions missing verification timestamps`,
        impact: 'Compliance and audit trail issues',
        recommendation: 'Implement mandatory verification timestamps',
        status: 'Open',
        count: unverifiedTransactions
      });
    }

    // Check for overdue loan payments
    const overdueLoans = await EmiLoan.countDocuments({
      status: 'Active',
      next_due_date: { $lt: currentDate }
    });

    if (overdueLoans > 0) {
      auditFindings.push({
        id: 'overdue-loans',
        category: 'Loans',
        severity: 'High',
        description: `${overdueLoans} loans have overdue payments`,
        impact: 'Financial risk and collection issues',
        recommendation: 'Implement automated overdue payment notifications',
        status: 'Open',
        count: overdueLoans
      });
    }

    // Generate audit report
    const auditReport = {
      id: `audit-${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
      auditDate: currentDate.toISOString().split('T')[0],
      auditedBy: 'System Audit',
      periodStart: lastMonth.toISOString().split('T')[0],
      periodEnd: currentDate.toISOString().split('T')[0],
      findings: auditFindings,
      recommendations: [
        'Strengthen internal controls for loan approval process',
        'Implement automated backup procedures',
        'Enhance member data privacy measures',
        'Regular reconciliation of account balances'
      ],
      status: 'Completed'
    };

    res.json(createResponse.success([auditReport], 'Audit report generated successfully'));
  } catch (error) {
    logger.error('Error generating audit report:', error);
    res.status(500).json(createResponse.error('Failed to generate audit report'));
  }
}));

// @route   POST /api/v1/reports/custom
// @desc    Generate custom report with selected metrics
// @access  Private (Admin/Manager)
router.post('/custom', managerOrAdmin, asyncHandler(async (req, res) => {
  const { name, type, metrics, dateFrom, dateTo } = req.body;

  try {
    const startDate = new Date(dateFrom);
    const endDate = new Date(dateTo);

    // Fetch data based on selected metrics
    const reportData = {};

    // Helper function to aggregate data
    const aggregateData = async (collection, matchCriteria, sumField) => {
      return await collection.aggregate([
        { $match: matchCriteria },
        { $group: { _id: null, total: { $sum: sumField } } }
      ]);
    };

    // Total Deposits
    if (metrics.includes('Total Deposits')) {
      const deposits = await Transaction.aggregate([
        {
          $match: {
            transaction_type: 'deposit',
            transaction_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      reportData.totalDeposits = deposits[0]?.total || 0;
    }

    // Loan Disbursements
    if (metrics.includes('Loan Disbursements')) {
      const disbursements = await EmiLoan.aggregate([
        {
          $match: {
            disbursement_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$principal_amount' } } }
      ]);
      reportData.loanDisbursements = disbursements[0]?.total || 0;
    }

    // Active Loans
    if (metrics.includes('Active Loans')) {
      const activeLoans = await EmiLoan.countDocuments({
        status: 'Active',
        disbursement_date: { $lte: endDate }
      });
      reportData.activeLoans = activeLoans;
    }

    // New Accounts
    if (metrics.includes('New Accounts')) {
      const newAccounts = await RdAccount.countDocuments({
        createdAt: { $gte: startDate, $lte: endDate }
      });
      reportData.newAccounts = newAccounts;
    }

    // Interest Earned
    if (metrics.includes('Interest Earned')) {
      const interest = await Transaction.aggregate([
        {
          $match: {
            transaction_type: 'interest',
            transaction_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      reportData.interestEarned = interest[0]?.total || 0;
    }

    // Fees Collected
    if (metrics.includes('Fees Collected')) {
      const fees = await Transaction.aggregate([
        {
          $match: {
            transaction_type: { $in: ['fee', 'penalty'] },
            transaction_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      reportData.feesCollected = fees[0]?.total || 0;
    }

    // Overdue Payments
    if (metrics.includes('Overdue Payments')) {
      const overdueLoans = await EmiLoan.find({
        status: 'Active',
        next_due_date: { $lt: new Date() }
      });
      reportData.overduePayments = overdueLoans.length;
    }

    // Net Profit
    if (metrics.includes('Net Profit')) {
      const revenue = await Transaction.aggregate([
        {
          $match: {
            transaction_type: { $in: ['interest', 'fee', 'penalty'] },
            transaction_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      const expenses = await Expense.aggregate([
        {
          $match: {
            expense_date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      const totalRevenue = revenue[0]?.total || 0;
      const totalExpenses = expenses[0]?.total || 0;
      reportData.netProfit = totalRevenue - totalExpenses;
    }

    const report = {
      name,
      type,
      metrics,
      dateRange: {
        from: dateFrom,
        to: dateTo
      },
      data: reportData,
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.id
    };

    logger.info(`Custom report generated: ${name}`, {
      userId: req.user.id,
      reportType: type,
      metrics: metrics.length
    });

    res.json(createResponse.success(report, 'Custom report generated successfully'));
  } catch (error) {
    logger.error('Error generating custom report:', error);
    res.status(500).json(createResponse.error('Failed to generate custom report', error.message));
  }
}));

module.exports = router;
