const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All inventory routes require authentication
router.use(requireAuth);

// Get inventory
router.get('/', inventoryController.getInventoryHistory);
router.get('/summary', inventoryController.getInventorySummary);
router.get('/recent', inventoryController.getRecentInventory);
router.get('/low-stock', inventoryController.getLowStock);
router.get('/product/:productId', inventoryController.getProductInventoryHistory);

// Adjust stock (admin and manager only)
router.post('/adjust', roleCheck(['admin', 'manager']), inventoryController.adjustStock);

module.exports = router;
