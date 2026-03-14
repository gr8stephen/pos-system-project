const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All customer routes require authentication
router.use(requireAuth);

// Get customers
router.get('/', customerController.getAllCustomers);
router.get('/search', customerController.searchCustomers);
router.get('/top', customerController.getTopCustomers);
router.get('/:customerId', customerController.getCustomerById);

// Create customer (all authenticated users can add customers)
router.post('/', customerController.createCustomer);

// Update customer
router.put('/:customerId', customerController.updateCustomer);

// Delete customer (admin and manager only)
router.delete('/:customerId', roleCheck(['admin', 'manager']), customerController.deleteCustomer);

// Redeem loyalty points
router.post('/:customerId/redeem-points', customerController.redeemPoints);

module.exports = router;
