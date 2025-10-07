const mongoose = require('mongoose');

const rdAccountSchema = new mongoose.Schema({
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  monthly_installment: {
    type: Number,
    required: true,
    min: 0
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  total_deposited: {
    type: Number,
    default: 0,
    min: 0
  },
  maturity_date: {
    type: Date
  },
  maturity_amount: {
    type: Number,
    min: 0
  },
  interest_rate: {
    type: Number,
    default: 8.5,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['Active', 'Mature', 'Closed', 'Suspended'],
    default: 'Active'
  }
}, {
  timestamps: true
});

// Indexes
rdAccountSchema.index({ member_id: 1 });
rdAccountSchema.index({ status: 1 });

module.exports = mongoose.model('RdAccount', rdAccountSchema);
