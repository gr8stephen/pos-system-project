const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Public routes (for barcode lookup during sale)
router.get('/barcode/:barcode', productController.getProductByBarcode);

// Protected routes
router.get('/', requireAuth, productController.getAllProducts);
router.get('/categories', requireAuth, productController.getCategories);
router.get('/low-stock', requireAuth, productController.getLowStock);
router.get('/:productId', requireAuth, productController.getProductById);

// Admin and Manager routes
router.post('/', requireAuth, roleCheck(['admin', 'manager']), productController.createProduct);
router.put('/:productId', requireAuth, roleCheck(['admin', 'manager']), productController.updateProduct);
router.delete('/:productId', requireAuth, roleCheck(['admin']), productController.deleteProduct);

module.exports = router;
