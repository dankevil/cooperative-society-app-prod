const mongoose = require('mongoose');

const emiLoanSchema = new mongoose.Schema({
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
    required: true,
    min: 0,
    max: 100
  },
  term_months: {
    type: Number,
    required: true,
    min: 1
  },
  monthly_emi: {
    type: Number,
    required: true,
    min: 0
  },
  total_amount: {
    type: Number,
    required: true,
    min: 0
  },
  disbursed_amount: {
    type: Number,
    required: true,
    min: 0
  },
  outstanding_balance: {
    type: Number,
    required: true,
    min: 0
  },
  total_paid: {
    type: Number,
    default: 0,
    min: 0
  },
  next_due_date: {
    type: Date
  },
  disbursed_date: {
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
emiLoanSchema.index({ member_id: 1 });
emiLoanSchema.index({ status: 1 });
emiLoanSchema.index({ next_due_date: 1 });

module.exports = mongoose.model('EmiLoan', emiLoanSchema);