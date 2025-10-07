const express = require('express');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate sequential account number
const generateAccountNumber = async () => {
  const lastAccount = await Account.findOne().sort({ createdDate: -1 });
  if (!lastAccount) return 'JJSACCS001';
  const lastNum = parseInt(lastAccount.accNumber.replace('JJSACCS', '')) || 0;
  return `JJSACCS${(lastNum + 1).toString().padStart(3, '0')}`;
};

// GET /api/accounts - List accounts with optional filtering
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { accNumber: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const accounts = await Account.find(query).sort({ createdDate: -1 });
    res.json({ success: true, accounts });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/accounts - Create new account
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { customerName, phone, address, aadhar, pan, customerPhoto, nominee, initialDeposit, recurringDeposit } = req.body;

    // Validate required fields
    if (!customerName || !phone || !address || !nominee || initialDeposit < 100) {
      return res.status(400).json({ success: false, error: 'Missing or invalid required fields' });
    }

    // Generate account number and customer ID
    const accNumber = await generateAccountNumber();
    const customerId = `CUST${Date.now()}`;

    const newAccount = new Account({
      accNumber,
      customerId,
      customerName,
      phone,
      address,
      aadhar,
      pan,
      customerPhoto,
      nominee,
      rdBalance: initialDeposit,
      installment: recurringDeposit,
      status: 'Active',
    });

    await newAccount.save();

    // Record initial deposit as transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber,
      type: 'Credit',
      amount: initialDeposit,
      description: 'Initial RD Deposit',
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode: 'System',
      category: 'DEPOSIT_RD',
    });
    await transaction.save();

    res.json({ success: true, message: 'Account created successfully', account: newAccount });
  } catch (error) {
    console.error('Error creating account:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// PUT /api/accounts/:accNumber - Update account
router.put('/:accNumber', authenticateToken, async (req, res) => {
  try {
    const { accNumber } = req.params;
    const { customerName, phone, address, nominee, recurringDeposit } = req.body;

    const account = await Account.findOne({ accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    // Update fields
    if (customerName) account.customerName = customerName;
    if (phone) account.phone = phone;
    if (address) account.address = address;
    if (nominee) account.nominee = nominee;
    if (recurringDeposit) account.installment = recurringDeposit;

    await account.save();
    res.json({ success: true, message: 'Account updated successfully' });
  } catch (error) {
    console.error('Error updating account:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// DELETE /api/accounts/:accNumber - Delete account (requires zero balance)
router.delete('/:accNumber', authenticateToken, async (req, res) => {
  try {
    const { accNumber } = req.params;

    const account = await Account.findOne({ accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    if (account.rdBalance > 0) {
      return res.status(400).json({ success: false, error: 'Cannot delete account with positive balance' });
    }

    await Account.deleteOne({ accNumber });
    res.json({ success: true, message: 'Account removed successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/accounts/:accNumber/close - Close account and withdraw balance
router.post('/:accNumber/close', authenticateToken, async (req, res) => {
  try {
    const { accNumber } = req.params;

    const account = await Account.findOne({ accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    if (account.status === 'Closed') {
      return res.status(400).json({ success: false, error: 'Account already closed' });
    }

    // Record withdrawal transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber,
      type: 'Debit',
      amount: account.rdBalance,
      description: 'Account Closure Withdrawal',
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode: 'System',
      category: 'WITHDRAWAL',
    });
    await transaction.save();

    // Close account
    account.status = 'Closed';
    await account.save();

    res.json({
      success: true,
      message: 'Account closed successfully',
      withdrawalAmount: account.rdBalance,
    });
  } catch (error) {
    console.error('Error closing account:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/accounts/:accNumber/bulk-deposit - Record bulk RD deposit
router.post('/:accNumber/bulk-deposit', authenticateToken, async (req, res) => {
  try {
    const { accNumber } = req.params;
    const { amount, paymentMode } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid deposit amount' });
    }

    const account = await Account.findOne({ accNumber });
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    // Update balance
    account.rdBalance += amount;
    await account.save();

    // Record transaction
    const transaction = new Transaction({
      transId: `TXN${Date.now()}`,
      accNumber,
      type: 'Credit',
      amount,
      description: 'Bulk RD Deposit',
      status: 'Completed',
      recordedBy: req.user.adminId,
      paymentMode,
      category: 'DEPOSIT_RD',
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Bulk deposit recorded successfully',
      newBalance: account.rdBalance,
    });
  } catch (error) {
    console.error('Error recording bulk deposit:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
