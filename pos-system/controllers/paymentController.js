const axios = require('axios');
require('dotenv').config();

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

class PaymentController {
  // Initialize Paystack payment
  static async initializePayment(req, res) {
    try {
      const { email, amount, currency = 'GHS', metadata = {} } = req.body;

      console.log('Payment initialization request:', { email, amount, currency, metadata });
      console.log('Paystack Secret Key configured:', !!process.env.PAYSTACK_SECRET_KEY);

      if (!email || !amount) {
        return res.status(400).json({
          success: false,
          message: 'Email and amount are required'
        });
      }

      const amountInKobo = Math.round(amount * 100);

      const response = await axios.post(
        `${PAYSTACK_BASE_URL}/transaction/initialize`,
        {
          email,
          amount: amountInKobo,
          currency,
          metadata: {
            ...metadata,
            userId: req.session.userId,
            cartItems: metadata.cartItems || []
          }
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Paystack response:', response.data);

      res.json({
        success: true,
        data: {
          authorizationUrl: response.data.data.authorization_url,
          reference: response.data.data.reference,
          accessCode: response.data.data.access_code
        }
      });
    } catch (error) {
      console.error('Paystack initialize error:', error.response?.data || error.message);
      console.error('Full error:', error);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || error.message || 'Failed to initialize payment'
      });
    }
  }

  // Verify Paystack payment
  static async verifyPayment(req, res) {
    try {
      const { reference } = req.body;

      if (!reference) {
        return res.status(400).json({
          success: false,
          message: 'Reference is required'
        });
      }

      const response = await axios.get(
        `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`
          }
        }
      );

      const paymentData = response.data.data;

      if (paymentData.status === 'success') {
        res.json({
          success: true,
          data: {
            verified: true,
            reference: paymentData.reference,
            amount: paymentData.amount / 100,
            currency: paymentData.currency,
            customer: paymentData.customer,
            paymentMethod: paymentData.authorization?.channel || 'card',
            transactionId: paymentData.id
          }
        });
      } else {
        res.json({
          success: true,
          data: {
            verified: false,
            message: 'Payment not successful'
          }
        });
      }
    } catch (error) {
      console.error('Paystack verify error:', error.response?.data || error.message);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || 'Failed to verify payment'
      });
    }
  }

  // Handle Paystack webhook
  static async handleWebhook(req, res) {
    const hash = require('crypto')
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ message: 'Invalid signature' });
    }

    const event = req.body.event;
    const paymentData = req.body.data;

    console.log(`Paystack webhook received: ${event}`);

    try {
      switch (event) {
        case 'charge.success':
          console.log('Payment successful:', paymentData.reference);
          break;
        case 'charge.failed':
          console.log('Payment failed:', paymentData.reference);
          break;
        default:
          console.log(`Unhandled event: ${event}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Webhook processing error:', error);
      res.status(500).json({ message: 'Webhook processing failed' });
    }
  }

  // Create charge (for card payments)
  static async createCharge(req, res) {
    try {
      const { email, amount, cardDetails, metadata = {} } = req.body;

      if (!email || !amount || !cardDetails) {
        return res.status(400).json({
          success: false,
          message: 'Email, amount, and card details are required'
        });
      }

      const amountInKobo = Math.round(amount * 100);

      const response = await axios.post(
        `${PAYSTACK_BASE_URL}/charge`,
        {
          email,
          amount: amountInKobo,
          card: {
            cvv: cardDetails.cvv,
            expiry_month: cardDetails.expiryMonth,
            expiry_year: cardDetails.expiryYear,
            number: cardDetails.number
          },
          metadata: {
            ...metadata,
            userId: req.session.userId
          }
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      res.json({
        success: true,
        data: {
          reference: response.data.data.reference,
          requiresOTP: response.data.data.require_otp,
          requiresPin: response.data.data.require_pin,
          requiresVerification: response.data.data.require_verification
        }
      });
    } catch (error) {
      console.error('Paystack charge error:', error.response?.data || error.message);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || 'Failed to create charge'
      });
    }
  }

  // Submit OTP for card payment
  static async submitOTP(req, res) {
    try {
      const { reference, otp } = req.body;

      if (!reference || !otp) {
        return res.status(400).json({
          success: false,
          message: 'Reference and OTP are required'
        });
      }

      const response = await axios.post(
        `${PAYSTACK_BASE_URL}/charge/submit_otp`,
        {
          reference,
          otp
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const paymentData = response.data.data;

      if (paymentData.status === 'success') {
        res.json({
          success: true,
          data: {
            verified: true,
            reference: paymentData.reference,
            amount: paymentData.amount / 100
          }
        });
      } else {
        res.json({
          success: true,
          data: {
            verified: false,
            message: 'Payment processing'
          }
        });
      }
    } catch (error) {
      console.error('Paystack OTP error:', error.response?.data || error.message);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || 'Failed to submit OTP'
      });
    }
  }

  // Submit PIN for card payment
  static async submitPin(req, res) {
    try {
      const { reference, pin } = req.body;

      if (!reference || !pin) {
        return res.status(400).json({
          success: false,
          message: 'Reference and PIN are required'
        });
      }

      const response = await axios.post(
        `${PAYSTACK_BASE_URL}/charge/submit_pin`,
        {
          reference,
          pin
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      res.json({
        success: true,
        data: {
          reference: response.data.data.reference,
          requiresOTP: response.data.data.require_otp
        }
      });
    } catch (error) {
      console.error('Paystack PIN error:', error.response?.data || error.message);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || 'Failed to submit PIN'
      });
    }
  }

  // Get transaction details
  static async getTransaction(req, res) {
    try {
      const { reference } = req.params;

      const response = await axios.get(
        `${PAYSTACK_BASE_URL}/transaction/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`
          }
        }
      );

      res.json({
        success: true,
        data: response.data.data
      });
    } catch (error) {
      console.error('Paystack get transaction error:', error.response?.data || error.message);
      res.status(500).json({
        success: false,
        message: error.response?.data?.message || 'Failed to get transaction'
      });
    }
  }
}

module.exports = PaymentController;
