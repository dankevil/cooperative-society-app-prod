const mongoose = require('mongoose');

const paymentUploadSchema = new mongoose.Schema({
  uploadId: {
    type: String,
    unique: true,
    required: true,
  },
  date: {
    type: Date,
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
  amount: {
    type: Number,
    required: true,
  },
  details: {
    type: String,
    required: true,
  },
  screenshotDataUrl: {
    type: String, // Base64 encoded image
    required: true,
  },
  status: {
    type: String,
    enum: ['Pending Verification', 'Approved', 'Rejected'],
    default: 'Pending Verification',
  },
  verifiedBy: {
    type: String,
    default: null,
  },
  verificationDate: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model('PaymentUpload', paymentUploadSchema);
