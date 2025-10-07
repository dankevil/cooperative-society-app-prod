const Joi = require('joi');

// Validation schemas
const accountSchema = Joi.object({
  customerName: Joi.string().required(),
  phone: Joi.string().pattern(/^\d{10}$/).required(),
  address: Joi.string().required(),
  aadhar: Joi.string().pattern(/^\d{12}$/).optional(),
  pan: Joi.string().pattern(/^[A-Z]{5}\d{4}[A-Z]{1}$/).optional(),
  nominee: Joi.string().required(),
  initialDeposit: Joi.number().min(100).required(),
  recurringDeposit: Joi.number().min(0).required(),
});

const loanSchema = Joi.object({
  linkedAccNumber: Joi.string().required(),
  principal: Joi.number().min(1000).required(),
  term: Joi.number().min(1).required(),
  interestRate: Joi.number().min(0).required(),
  interestType: Joi.string().valid('reducing', 'flat').required(),
  purpose: Joi.string().required(),
  guarantor1: Joi.string().required(),
  guarantor2: Joi.string().required(),
});

const transactionSchema = Joi.object({
  accNumber: Joi.string().required(),
  type: Joi.string().valid('Credit', 'Debit').required(),
  amount: Joi.number().positive().required(),
  description: Joi.string().required(),
  paymentMode: Joi.string().valid('Cash', 'Bank Transfer', 'UPI', 'Online', 'System').required(),
  category: Joi.string().required(),
});

// Validation middleware
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, error: error.details[0].message });
  }
  next();
};

module.exports = { validate, accountSchema, loanSchema, transactionSchema };
