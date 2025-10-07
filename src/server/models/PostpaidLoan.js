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
  interestPaid: {
    type: Number,
    required: true,
  },
  principalPaid: {
    type: Number,
    required: true,
  },
  transId: {
    type: String,
    required: true,
  },
}, { _id: false });

const postpaidLoanSchema = new mongoose.Schema({
  ppLoanId: {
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
  disbursalDate: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['Active', 'Foreclosed'],
    default: 'Active',
  },
  payments: [paymentSchema],
  monthlyPayments: {
    type: Map,
    of: Number,
    default: new Map(),
  },
});

module.exports = mongoose.model('PostpaidLoan', postpaidLoanSchema);
