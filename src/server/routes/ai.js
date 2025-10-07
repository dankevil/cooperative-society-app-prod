const express = require('express');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Mock AI auto-categorization for transactions
const categorizeTransaction = (description, amount) => {
  const lowerDesc = description.toLowerCase();
  if (lowerDesc.includes('rd') || lowerDesc.includes('deposit')) {
    return 'DEPOSIT_RD';
  } else if (lowerDesc.includes('emi') || lowerDesc.includes('loan')) {
    return 'LOAN_PAYMENT';
  } else if (lowerDesc.includes('interest')) {
    return 'POSTPAID_PAYMENT';
  } else if (lowerDesc.includes('penalty')) {
    return 'PENALTY';
  } else if (lowerDesc.includes('expense') || amount < 0) {
    return 'EXPENSE';
  } else {
    return 'OTHER';
  }
};

// Mock AI prediction for loan approval risk
const predictLoanRisk = (amount, term, creditScore, income) => {
  // Simple mock logic
  const riskScore = (amount / income) * (term / 12) * (1 - creditScore / 100);
  if (riskScore > 0.5) return 'high';
  else if (riskScore > 0.3) return 'medium';
  else return 'low';
};

// POST /api/ai/categorize - Auto-categorize transaction
router.post('/categorize', authenticateToken, (req, res) => {
  try {
    const { description, amount } = req.body;

    if (!description || !amount) {
      return res.status(400).json({ success: false, error: 'Description and amount are required' });
    }

    const category = categorizeTransaction(description, amount);

    res.json({
      success: true,
      category,
      confidence: 0.85, // Mock confidence
    });
  } catch (error) {
    console.error('Error categorizing transaction:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// POST /api/ai/predict-risk - Predict loan approval risk
router.post('/predict-risk', authenticateToken, (req, res) => {
  try {
    const { amount, term, creditScore, income } = req.body;

    if (!amount || !term || !creditScore || !income) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    const risk = predictLoanRisk(amount, term, creditScore, income);

    res.json({
      success: true,
      risk,
      score: Math.random() * 100, // Mock score
    });
  } catch (error) {
    console.error('Error predicting risk:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;
