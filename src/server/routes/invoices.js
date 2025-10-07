const express = require('express');
const Invoice = require('../models/Invoice');
const Account = require('../models/Account');
const EMILoan = require('../models/EMILoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/invoices/generate - Generate invoices for selected accounts
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { year, month, accountNumbers } = req.body;

    if (!accountNumbers || accountNumbers.length === 0) {
      return res.status(400).json({ success: false, error: 'Account numbers are required' });
    }

    const invoices = [];

    for (const accNumber of accountNumbers) {
      const account = await Account.findOne({ accNumber });
      if (!account) continue;

      const lineItems = [];
      let totalDue = 0;

      // RD Installment
      lineItems.push({
        description: 'Current Month RD Installment',
        amount: account.installment,
      });
      totalDue += account.installment;

      // EMI Dues
      const emiLoans = await EMILoan.find({ linkedAccNumber: accNumber, status: 'Active' });
      for (const loan of emiLoans) {
        const monthlyPayment = loan.installment || loan.principal * loan.interestRate / 12;
        lineItems.push({
          description: `EMI for Loan ${loan.loanId}`,
          amount: monthlyPayment,
        });
        totalDue += monthlyPayment;
      }

      // Postpaid Interest
      const postpaidLoans = await PostpaidLoan.find({ linkedAccNumber: accNumber, status: 'Active' });
      for (const loan of postpaidLoans) {
        const interest = loan.principal * 0.025; // 2.5% monthly
        lineItems.push({
          description: `Postpaid Interest for Loan ${loan.ppLoanId}`,
          amount: interest,
        });
        totalDue += interest;
      }

      // Previous month outstanding
      const previousTransactions = await Transaction.find({
        accNumber,
        date: { $gte: new Date(year, month - 2, 1), $lt: new Date(year, month - 1, 1) },
      });
      const previousOutstanding = previousTransactions.reduce((sum, t) => {
        if (t.type === 'Credit') return sum + t.amount;
        return sum - t.amount;
      }, 0);
      if (previousOutstanding > 0) {
        lineItems.push({
          description: 'Previous Month Outstanding',
          amount: previousOutstanding,
        });
        totalDue += previousOutstanding;
      }

      const invoice = new Invoice({
        period: `${year}-${month.toString().padStart(2, '0')}`,
        customerName: account.customerName,
        accNumber,
        invoiceFor: `${month}/${year}`,
        dueDate: `10/${month + 1}/${year}`,
        lineItems,
        totalDue,
      });

      await invoice.save();
      invoices.push(invoice);
    }

    res.json({
      success: true,
      message: 'Invoices generated successfully',
      invoices: invoices.map(inv => ({
        customerName: inv.customerName,
        accNumber: inv.accNumber,
        totalDue: inv.totalDue,
        lineItems: inv.lineItems,
      })),
    });
  } catch (error) {
    console.error('Error generating invoices:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/invoices/:year/:month - Get saved invoices for specific month
router.get('/:year/:month', authenticateToken, async (req, res) => {
  try {
    const { year, month } = req.params;
    const period = `${year}-${month.toString().padStart(2, '0')}`;

    const invoices = await Invoice.find({ period });

    res.json({ success: true, invoices });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/invoices/send - Queue invoices for delivery
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { year, month, deliveryMethods } = req.body;
    const period = `${year}-${month.toString().padStart(2, '0')}`;

    const invoices = await Invoice.find({ period });

    // Simulate queuing (in real app, integrate with email/SMS services)
    const queuedCount = invoices.length;

    res.json({
      success: true,
      message: 'Invoices queued for delivery',
      queuedCount,
      deliveryMethods,
    });
  } catch (error) {
    console.error('Error queuing invoices:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
