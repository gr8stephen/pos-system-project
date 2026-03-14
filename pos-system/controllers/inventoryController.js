const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
require('dotenv').config();

const LOW_STOCK_THRESHOLD = parseInt(process.env.LOW_STOCK_THRESHOLD) || 10;

// Get all inventory changes
exports.getInventoryHistory = async (req, res) => {
  try {
    const { product_id, operation_type, startDate, endDate, limit = 50 } = req.query;
    
    const filters = {
      product_id,
      operation_type,
      startDate,
      endDate,
      limit: parseInt(limit)
    };
    
    const history = await Inventory.getAll(filters);
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get inventory history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching inventory history'
    });
  }
};

// Get low stock products
exports.getLowStock = async (req, res) => {
  try {
    const { threshold = LOW_STOCK_THRESHOLD } = req.query;
    const products = await Inventory.getLowStock(parseInt(threshold));
    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching low stock products'
    });
  }
};

// Get inventory summary
exports.getInventorySummary = async (req, res) => {
  try {
    const summary = await Inventory.getSummary();
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Get inventory summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching inventory summary'
    });
  }
};

// Get recent inventory changes
exports.getRecentInventory = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const recent = await Inventory.getRecent(parseInt(limit));
    res.json({
      success: true,
      data: recent
    });
  } catch (error) {
    console.error('Get recent inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent inventory changes'
    });
  }
};

// Adjust stock
exports.adjustStock = async (req, res) => {
  try {
    const { product_id, quantity_change, reason } = req.body;
    
    if (!product_id || !quantity_change) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and quantity change are required'
      });
    }
    
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const newQuantity = product.quantity + parseInt(quantity_change);
    
    if (newQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock. Current quantity: ' + product.quantity
      });
    }
    
    await Inventory.adjustStock(
      product_id,
      parseInt(quantity_change),
      req.session.userId,
      reason || 'Manual adjustment'
    );
    
    res.json({
      success: true,
      message: 'Stock adjusted successfully',
      data: {
        productId: product_id,
        previousQuantity: product.quantity,
        newQuantity: newQuantity,
        change: parseInt(quantity_change)
      }
    });
  } catch (error) {
    console.error('Adjust stock error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error adjusting stock'
    });
  }
};

// Get product inventory history
exports.getProductInventoryHistory = async (req, res) => {
  try {
    const { productId } = req.params;
    const { limit = 50 } = req.query;
    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const history = await Inventory.getByProduct(productId, parseInt(limit));
    res.json({
      success: true,
      data: {
        product,
        history
      }
    });
  } catch (error) {
    console.error('Get product inventory history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching product inventory history'
    });
  }
};
