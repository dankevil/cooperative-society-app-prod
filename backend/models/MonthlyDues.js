const mongoose = require('mongoose');

const monthlyDuesSchema = new mongoose.Schema({
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  due_month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  due_year: {
    type: Number,
    required: true,
    min: 2000
  },
  rd_due_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  emi_due_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  postpaid_due_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  penalty_amount: {
    type: Number,
    default: 0,
    min: 0
  },
  total_due: {
    type: Number,
    required: true,
    min: 0
  },
  amount_collected: {
    type: Number,
    default: 0,
    min: 0
  },
  net_due: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Pending', 'Overdue'],
    default: 'Pending'
  },
  due_date: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Indexes
monthlyDuesSchema.index({ member_id: 1 });
monthlyDuesSchema.index({ due_month: 1, due_year: 1 });
monthlyDuesSchema.index({ status: 1 });
monthlyDuesSchema.index({ member_id: 1, due_month: 1, due_year: 1 }, { unique: true });

module.exports = mongoose.model('MonthlyDues', monthlyDuesSchema);
