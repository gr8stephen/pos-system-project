const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/paymentController');
const requireAuth = require('../middleware/auth');

// All payment routes require authentication
router.use(requireAuth);

// Initialize payment (for mobile money or card)
router.post('/initialize', PaymentController.initializePayment);

// Verify payment
router.post('/verify', PaymentController.verifyPayment);

// Create charge (for card payments)
router.post('/charge', PaymentController.createCharge);

// Submit OTP
router.post('/otp', PaymentController.submitOTP);

// Submit PIN
router.post('/pin', PaymentController.submitPin);

// Get transaction details
router.get('/transaction/:reference', PaymentController.getTransaction);

// Webhook (no auth - called by Paystack)
router.post('/webhook', PaymentController.handleWebhook);

module.exports = router;
