const mongoose = require('mongoose');

const fileUploadSchema = new mongoose.Schema({
  original_name: {
    type: String,
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  file_path: {
    type: String,
    required: true
  },
  file_size: {
    type: Number,
    required: true,
    min: 0
  },
  mime_type: {
    type: String
  },
  entity_type: {
    type: String
  },
  entity_id: {
    type: mongoose.Schema.Types.ObjectId
  },
  uploaded_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes
fileUploadSchema.index({ entity_type: 1, entity_id: 1 });
fileUploadSchema.index({ uploaded_by: 1 });

module.exports = mongoose.model('FileUpload', fileUploadSchema);