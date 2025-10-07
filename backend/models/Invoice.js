const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  invoice_number: {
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
  invoice_month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  invoice_year: {
    type: Number,
    required: true,
    min: 2000
  },
  line_items: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  tax_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  total_amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Paid', 'Cancelled'],
    default: 'Draft'
  },
  generated_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  generated_date: {
    type: Date,
    required: true
  },
  due_date: {
    type: Date
  },
  paid_date: {
    type: Date
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes
invoiceSchema.index({ member_id: 1 });
invoiceSchema.index({ invoice_month: 1, invoice_year: 1 });
invoiceSchema.index({ status: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
