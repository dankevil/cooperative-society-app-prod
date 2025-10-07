const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transaction_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member'
  },
  reference_type: {
    type: String,
    enum: ['RD_DEPOSIT', 'EMI_PAYMENT', 'POSTPAID_PAYMENT', 'LOAN_DISBURSEMENT', 'WITHDRAWAL', 'PENALTY', 'INTEREST', 'EXPENSE', 'OTHER'],
    required: true
  },
  reference_id: {
    type: mongoose.Schema.Types.ObjectId
  },
  transaction_type: {
    type: String,
    enum: ['DEBIT', 'CREDIT'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  description: {
    type: String
  },
  payment_method: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Cheque', 'Online', 'UPI'],
    default: 'Cash'
  },
  transaction_date: {
    type: Date,
    required: true
  },
  verified_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verified_at: {
    type: Date
  },
  status: {
    type: String,
    enum: ['Pending', 'Completed', 'Failed', 'Cancelled'],
    default: 'Completed'
  },
  bank_details: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes
transactionSchema.index({ member_id: 1 });
transactionSchema.index({ transaction_date: 1 });
transactionSchema.index({ reference_type: 1 });
transactionSchema.index({ status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
