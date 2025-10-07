const mongoose = require('mongoose');

const paymentSubmissionSchema = new mongoose.Schema({
  member_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  payment_type: {
    type: String,
    enum: ['RD Installment', 'Loan EMI', 'Postpaid Interest', 'Penalty', 'Other'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  payment_proof_urls: {
    type: [String]
  },
  bank_details: {
    type: mongoose.Schema.Types.Mixed
  },
  submitted_date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Submitted', 'Verified', 'Rejected', 'Flagged'],
    default: 'Submitted'
  },
  verified_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verified_at: {
    type: Date
  },
  rejection_reason: {
    type: String
  },
  flag_reason: {
    type: String
  },
  transaction_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction'
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes
paymentSubmissionSchema.index({ member_id: 1 });
paymentSubmissionSchema.index({ status: 1 });
paymentSubmissionSchema.index({ submitted_date: 1 });

module.exports = mongoose.model('PaymentSubmission', paymentSubmissionSchema);
