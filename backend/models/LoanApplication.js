const mongoose = require('mongoose');

const loanApplicationSchema = new mongoose.Schema({
  application_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  loan_type: {
    type: String,
    enum: ['EMI', 'Postpaid'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  term_months: {
    type: Number,
    min: 1
  },
  purpose: {
    type: String
  },
  interest_rate: {
    type: Number,
    min: 0,
    max: 100
  },
  monthly_emi: {
    type: Number,
    min: 0
  },
  total_amount: {
    type: Number,
    min: 0
  },
  application_date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Disbursed'],
    default: 'Pending'
  },
  approved_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approved_at: {
    type: Date
  },
  rejection_reason: {
    type: String
  },
  disbursed_at: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
loanApplicationSchema.index({ member_id: 1 });
loanApplicationSchema.index({ status: 1 });
loanApplicationSchema.index({ application_date: 1 });

module.exports = mongoose.model('LoanApplication', loanApplicationSchema);