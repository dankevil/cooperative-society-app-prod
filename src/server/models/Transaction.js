const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transId: {
    type: String,
    unique: true,
    required: true,
  },
  accNumber: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['Credit', 'Debit'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Completed', 'Voided'],
    default: 'Completed',
  },
  recordedBy: {
    type: String,
    required: true,
  },
  paymentMode: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'UPI', 'Online', 'System'],
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
});

module.exports = mongoose.model('Transaction', transactionSchema);
