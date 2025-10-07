const mongoose = require('mongoose');

const postpaidLoanSchema = new mongoose.Schema({
  loan_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  application_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LoanApplication'
  },
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  principal_amount: {
    type: Number,
    required: true,
    min: 0
  },
  interest_rate: {
    type: Number,
    default: 2.5,
    min: 0,
    max: 100
  },
  term_months: {
    type: Number,
    required: true,
    min: 1
  },
  total_amount: {
    type: Number,
    required: true,
    min: 0
  },
  outstanding_balance: {
    type: Number,
    required: true,
    min: 0
  },
  interest_paid: {
    type: Number,
    default: 0,
    min: 0
  },
  disbursed_date: {
    type: Date,
    required: true
  },
  due_date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Active', 'Completed', 'Defaulted', 'Foreclosed'],
    default: 'Active'
  },
  purpose: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes
postpaidLoanSchema.index({ member_id: 1 });
postpaidLoanSchema.index({ status: 1 });
postpaidLoanSchema.index({ due_date: 1 });

module.exports = mongoose.model('PostpaidLoan', postpaidLoanSchema);