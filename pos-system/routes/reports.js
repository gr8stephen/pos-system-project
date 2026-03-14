const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All report routes require authentication and admin/manager role
router.use(requireAuth);
router.use(roleCheck(['admin', 'manager']));

// Sales reports
router.get('/daily', reportController.getDailyReport);
router.get('/weekly', reportController.getWeeklyReport);

// Product reports
router.get('/products', reportController.getProductReport);
router.get('/categories', reportController.getCategoryReport);

// Inventory reports
router.get('/inventory', reportController.getInventoryReport);

// Employee reports
router.get('/cashiers', reportController.getCashierReport);

module.exports = router;
