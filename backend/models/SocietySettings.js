const mongoose = require('mongoose');

const societySettingsSchema = new mongoose.Schema({
  setting_key: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  setting_value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  data_type: {
    type: String,
    enum: ['string', 'number', 'boolean', 'json'],
    default: 'string'
  },
  description: {
    type: String
  },
  updated_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes - setting_key already has unique index from schema definition

module.exports = mongoose.model('SocietySettings', societySettingsSchema);
