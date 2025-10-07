const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  accNumber: {
    type: String,
    unique: true,
    required: true,
  },
  customerId: {
    type: String,
    unique: true,
    required: true,
  },
  customerName: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
  aadhar: {
    type: String,
    required: false,
  },
  pan: {
    type: String,
    required: false,
  },
  customerPhoto: {
    type: String, // Base64 encoded image
    required: false,
  },
  nominee: {
    type: String,
    required: true,
  },
  rdBalance: {
    type: Number,
    default: 0,
  },
  installment: {
    type: Number,
    required: true,
  },
  createdDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Active', 'Closed'],
    default: 'Active',
  },
  monthlyPayments: {
    type: Map,
    of: Number,
    default: new Map(),
  },
});

module.exports = mongoose.model('Account', accountSchema);
