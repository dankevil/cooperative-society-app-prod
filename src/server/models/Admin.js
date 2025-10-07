const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  adminId: {
    type: String,
    unique: true,
    required: true,
  },
  adminName: {
    type: String,
    required: true,
  },
  adminCode: {
    type: String,
    required: true,
    unique: true,
  },
  role: {
    type: String,
    enum: ['main', 'manager'],
    default: 'manager',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  lastLogin: {
    type: Date,
  },
});

// Hash password before saving
adminSchema.pre('save', async function(next) {
  if (!this.isModified('adminCode')) return next();

  const salt = await bcrypt.genSalt(12);
  this.adminCode = await bcrypt.hash(this.adminCode, salt);
  next();
});

module.exports = mongoose.model('Admin', adminSchema);
