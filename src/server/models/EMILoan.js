const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  principalPaid: {
    type: Number,
    required: true,
  },
  interestPaid: {
    type: Number,
    required: true,
  },
  type: {
    type: String,
    required: true,
  },
  balanceAfter: {
    type: Number,
    required: true,
  },
  transId: {
    type: String,
    required: true,
  },
}, { _id: false });

const emiLoanSchema = new mongoose.Schema({
  loanId: {
    type: String,
    unique: true,
    required: true,
  },
  customerId: {
    type: String,
    required: true,
  },
  linkedAccNumber: {
    type: String,
    required: true,
  },
  principal: {
    type: Number,
    required: true,
  },
  interestRate: {
    type: Number,
    required: true,
  },
  term: {
    type: Number,
    required: true,
  },
  interestType: {
    type: String,
    enum: ['reducing', 'flat'],
    required: true,
  },
  remainingBalance: {
    type: Number,
    default: function() { return this.principal; },
  },
  totalInterestPaid: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['Pending Approval', 'Active', 'Paid Off', 'Rejected', 'Voided'],
    default: 'Pending Approval',
  },
  applicationDate: {
    type: Date,
    default: Date.now,
  },
  createdDate: {
    type: Date,
    default: null,
  },
  payments: [paymentSchema],
  purpose: {
    type: String,
    required: true,
  },
  guarantor1: {
    type: String,
    required: true,
  },
  guarantor2: {
    type: String,
    required: true,
  },
  monthlyPayments: {
    type: Map,
    of: Number,
    default: new Map(),
  },
});

module.exports = mongoose.model('EMILoan', emiLoanSchema);
