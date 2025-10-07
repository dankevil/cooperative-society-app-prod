const express = require('express');
const Transaction = require('../models/Transaction');
const Account = require('../models/Account');
const EMILoan = require('../models/EMILoan');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate unique transaction ID
const generateTransId = () => `TXN${Date.now()}`;

// POST /api/transactions - Record consolidated payment
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { accNumber, paymentMode, components } = req.body;

    if (!accNumber || !components || components.length === 0) {
      return res.status(400).json({ success: false, error: 'Account number and payment components are required' });
    }

    const account = await Account.findOne({ accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    const transactions = [];
    let totalAmount = 0;

    for (const component of components) {
      const { type, amount } = component;
      if (!type || !amount || amount <= 0) continue;

      const transId = generateTransId();
      totalAmount += amount;

      // Update account or loan based on type
      switch (type) {
        case 'rd_payment':
          account.rdBalance += amount;
          await account.save();
          break;
        case 'emi_payment':
          // Handle EMI payment logic (simplified - would need loan ID)
          // In real implementation, update EMILoan balance
          break;
        case 'penalty':
          // Handle penalty payment
          break;
        default:
          // Handle other types
          break;
      }

      const transaction = new Transaction({
        transId,
        accNumber,
        type: 'Credit',
        amount,
        description: `${type.replace('_', ' ').toUpperCase()} Payment`,
        status: 'Completed',
        recordedBy: req.user.adminId,
        paymentMode,
        category: type.toUpperCase(),
        details: { category: type },
      });
      await transaction.save();
      transactions.push(transaction);
    }

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      totalAmount,
      transactions: transactions.map(t => ({
        transId: t.transId,
        type: t.type,
        amount: t.amount,
        category: t.category,
      })),
    });
  } catch (error) {
    console.error('Error recording transaction:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// GET /api/transactions - Get transaction history
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { accNumber, startDate, endDate, limit = 50 } = req.query;

    let query = {};

    if (accNumber) {
      query.accNumber = accNumber;
    }

    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const transactions = await Transaction.find(query)
      .sort({ date: -1 })
      .limit(parseInt(limit));

    res.json({ success: true, transactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/transactions/:transId/void - Void a transaction
router.put('/:transId/void', authenticateToken, async (req, res) => {
  try {
    const { transId } = req.params;

    const transaction = await Transaction.findOne({ transId });
    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    if (transaction.status === 'Voided') {
      return res.status(400).json({ success: false, error: 'Transaction already voided' });
    }

    // Reverse the transaction
    const account = await Account.findOne({ accNumber: transaction.accNumber });
    if (account) {
      if (transaction.type === 'Credit') {
        account.rdBalance -= transaction.amount;
      } else {
        account.rdBalance += transaction.amount;
      }
      await account.save();
    }

    // Update transaction status
    transaction.status = 'Voided';
    await transaction.save();

    res.json({ success: true, message: 'Transaction voided successfully' });
  } catch (error) {
    console.error('Error voiding transaction:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
