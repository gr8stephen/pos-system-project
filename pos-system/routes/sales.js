const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All sales routes require authentication
router.use(requireAuth);

// Create new sale
router.post('/', salesController.createSale);

// Get sales
router.get('/', salesController.getAllSales);
router.get('/today', salesController.getTodaySales);
router.get('/last', salesController.getLastSale); // Get last sale for current user
router.get('/:saleId', salesController.getSaleById);

// Customer purchase history
router.get('/customer/:customerId/history', salesController.getCustomerHistory);

// Refund sale (admin and manager only)
router.post('/:saleId/refund', roleCheck(['admin', 'manager']), salesController.refundSale);

module.exports = router;
