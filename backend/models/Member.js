const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  account_number: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  customer_id: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  customer_name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  address: {
    type: String
  },
  date_of_birth: {
    type: Date
  },
  aadhar_number: {
    type: String,
    trim: true
  },
  pan_number: {
    type: String,
    trim: true
  },
  nominee_name: {
    type: String,
    trim: true
  },
  nominee_relation: {
    type: String,
    trim: true
  },
  nominee_phone: {
    type: String,
    trim: true
  },
  photo_url: {
    type: String
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Closed'],
    default: 'Active'
  },
  verification_status: {
    type: String,
    enum: ['Pending', 'Verified', 'Rejected'],
    default: 'Pending'
  },
  verification_docs: {
    type: mongoose.Schema.Types.Mixed
  },
  kyc_date: {
    type: Date
  },
  opened_date: {
    type: Date,
    required: true
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes
memberSchema.index({ customer_name: 1 });
memberSchema.index({ phone: 1 });
memberSchema.index({ status: 1 });
memberSchema.index({ customer_name: 'text', account_number: 'text', phone: 'text' });

module.exports = mongoose.model('Member', memberSchema);