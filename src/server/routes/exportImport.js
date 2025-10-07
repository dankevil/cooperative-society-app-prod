const express = require('express');
const Account = require('../models/Account');
const EMILoan = require('../models/EMILoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const Expense = require('../models/Expense');
const Invoice = require('../models/Invoice');
const PaymentUpload = require('../models/PaymentUpload');
const Admin = require('../models/Admin');
const Settings = require('../models/Settings');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/export/data - Export all system data
router.get('/data', authenticateToken, async (req, res) => {
  try {
    const data = {
      accounts: await Account.find(),
      emiLoans: await EMILoan.find(),
      postpaidLoans: await PostpaidLoan.find(),
      transactions: await Transaction.find(),
      expenses: await Expense.find(),
      invoices: await Invoice.find(),
      paymentUploads: await PaymentUpload.find(),
      admins: await Admin.find(),
      settings: await Settings.find(),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="cooperative-data-export.json"');
    res.json(data);
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/import/data - Import system data
router.post('/data', authenticateToken, async (req, res) => {
  try {
    const data = req.body;

    if (!data) {
      return res.status(400).json({ success: false, error: 'No data provided' });
    }

    const stats = {
      accountsImported: 0,
      loansImported: 0,
      transactionsImported: 0,
      expensesImported: 0,
      invoicesImported: 0,
      paymentUploadsImported: 0,
      adminsImported: 0,
      settingsImported: 0,
    };

    // Clear existing data
    await Account.deleteMany();
    await EMILoan.deleteMany();
    await PostpaidLoan.deleteMany();
    await Transaction.deleteMany();
    await Expense.deleteMany();
    await Invoice.deleteMany();
    await PaymentUpload.deleteMany();
    await Admin.deleteMany();
    await Settings.deleteMany();

    // Import new data
    if (data.accounts) {
      await Account.insertMany(data.accounts);
      stats.accountsImported = data.accounts.length;
    }

    if (data.emiLoans) {
      await EMILoan.insertMany(data.emiLoans);
      stats.loansImported += data.emiLoans.length;
    }

    if (data.postpaidLoans) {
      await PostpaidLoan.insertMany(data.postpaidLoans);
      stats.loansImported += data.postpaidLoans.length;
    }

    if (data.transactions) {
      await Transaction.insertMany(data.transactions);
      stats.transactionsImported = data.transactions.length;
    }

    if (data.expenses) {
      await Expense.insertMany(data.expenses);
      stats.expensesImported = data.expenses.length;
    }

    if (data.invoices) {
      await Invoice.insertMany(data.invoices);
      stats.invoicesImported = data.invoices.length;
    }

    if (data.paymentUploads) {
      await PaymentUpload.insertMany(data.paymentUploads);
      stats.paymentUploadsImported = data.paymentUploads.length;
    }

    if (data.admins) {
      await Admin.insertMany(data.admins);
      stats.adminsImported = data.admins.length;
    }

    if (data.settings) {
      await Settings.insertMany(data.settings);
      stats.settingsImported = data.settings.length;
    }

    res.json({
      success: true,
      message: 'Data imported successfully',
      stats,
    });
  } catch (error) {
    console.error('Error importing data:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
