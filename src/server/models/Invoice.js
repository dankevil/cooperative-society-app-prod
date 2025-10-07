const mongoose = require('mongoose');

const lineItemSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  period: {
    type: String, // e.g., "2024-02"
    required: true,
  },
  customerName: {
    type: String,
    required: true,
  },
  accNumber: {
    type: String,
    required: true,
  },
  invoiceFor: {
    type: String,
    required: true,
  },
  dueDate: {
    type: String,
    required: true,
  },
  lineItems: [lineItemSchema],
  totalDue: {
    type: Number,
    required: true,
  },
  createdDate: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Invoice', invoiceSchema);
