const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const requireAuth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Public routes
router.post('/login', authController.login);
router.post('/logout', requireAuth, authController.logout);

// Protected routes
router.get('/me', requireAuth, authController.getCurrentUser);

// Admin only routes
router.get('/users', requireAuth, roleCheck(['admin']), authController.getAllUsers);
router.post('/users', requireAuth, roleCheck(['admin']), authController.createUser);
router.put('/users/:userId', requireAuth, roleCheck(['admin']), authController.updateUser);
router.delete('/users/:userId', requireAuth, roleCheck(['admin']), authController.deleteUser);

// Change password (authenticated users)
router.post('/change-password', requireAuth, authController.changePassword);

module.exports = router;
