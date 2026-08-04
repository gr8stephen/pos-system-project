const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
require('dotenv').config();

const TAX_RATE = parseFloat(process.env.TAX_RATE) || 0.1;

// Create new sale
exports.createSale = async (req, res) => {
  try {
    const { 
      items, 
      customer_id, 
      payment_method, 
      amount_paid, 
      discount_amount = 0,
      discount_percentage = 0,
      notes,
      paystack_reference 
    } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No items in cart'
      });
    }
    
    if (!payment_method || !amount_paid) {
      return res.status(400).json({
        success: false,
        message: 'Payment method and amount paid are required'
      });
    }
    
    // Validate stock availability
    const Product = require('../models/Product');
    for (const item of items) {
      const product = await Product.findById(item.product_id);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product not found: ${item.product_id}`
        });
      }
      if (product.quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.product_name}. Available: ${product.quantity}`
        });
      }
    }
    
    const result = await Sale.create({
      user_id: req.session.userId,
      customer_id,
      items,
      payment_method,
      amount_paid: parseFloat(amount_paid),
      discount_amount: parseFloat(discount_amount),
      discount_percentage: parseFloat(discount_percentage),
      tax_rate: TAX_RATE,
      notes,
      paystack_reference
    });
    
    res.status(201).json({
      success: true,
      message: 'Sale completed successfully',
      data: result
    });
  } catch (error) {
    console.error('Create sale error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error processing sale'
    });
  }
};

// Get sale by ID
exports.getSaleById = async (req, res) => {
  try {
    const { saleId } = req.params;
    const sale = await Sale.findById(saleId);
    
    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found'
      });
    }
    
    const items = await Sale.getItems(saleId);
    
    res.json({
      success: true,
      data: { ...sale, items }
    });
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sale'
    });
  }
};

// Get all sales
exports.getAllSales = async (req, res) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 20 } = req.query;
    
    const filters = {
      status,
      startDate,
      endDate
    };
    
    if (page) {
      const result = await Sale.getPaginated(
        parseInt(page),
        parseInt(limit),
        filters
      );
      return res.json({
        success: true,
        data: result
      });
    }
    
    const sales = await Sale.getAll(filters);
    res.json({
      success: true,
      data: sales
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sales'
    });
  }
};

// Get today's sales
exports.getTodaySales = async (req, res) => {
  try {
    const sales = await Sale.getTodaySales();
    res.json({
      success: true,
      data: sales
    });
  } catch (error) {
    console.error('Get today sales error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching today\'s sales'
    });
  }
};

// Refund sale
exports.refundSale = async (req, res) => {
  try {
    const { saleId } = req.params;
    const { reason } = req.body;
    
    const sale = await Sale.findById(saleId);
    
    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Sale not found'
      });
    }
    
    if (sale.status === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Sale has already been refunded'
      });
    }
    
    await Sale.refund(saleId, req.session.userId, reason);
    
    res.json({
      success: true,
      message: 'Sale refunded successfully'
    });
  } catch (error) {
    console.error('Refund sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing refund'
    });
  }
};

// Get customer purchase history
exports.getCustomerHistory = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { limit = 10 } = req.query;
    
    const history = await Customer.getPurchaseHistory(customerId, parseInt(limit));
    const totalSpent = await Customer.getTotalSpent(customerId);
    
    res.json({
      success: true,
      data: {
        purchases: history,
        totalSpent
      }
    });
  } catch (error) {
    console.error('Get customer history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching purchase history'
    });
  }
};

// Get last sale for current user
exports.getLastSale = async (req, res) => {
  try {
    const lastSale = await Sale.getLastSaleByUser(req.session.userId);
    
    if (!lastSale) {
      return res.status(404).json({
        success: false,
        message: 'No sales found'
      });
    }
    
    const items = await Sale.getItems(lastSale.sale_id);
    
    res.json({
      success: true,
      data: { ...lastSale, items }
    });
  } catch (error) {
    console.error('Get last sale error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching last sale'
    });
  }
};
