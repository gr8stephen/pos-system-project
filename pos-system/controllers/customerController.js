const Customer = require('../models/Customer');

// Get all customers
exports.getAllCustomers = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    
    if (page) {
      const result = await Customer.getPaginated(
        parseInt(page),
        parseInt(limit),
        search
      );
      return res.json({
        success: true,
        data: result
      });
    }
    
    const customers = await Customer.getAll();
    
    if (search) {
      const searched = await Customer.search(search);
      return res.json({
        success: true,
        data: searched
      });
    }
    
    res.json({
      success: true,
      data: customers
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching customers'
    });
  }
};

// Get customer by ID
exports.getCustomerById = async (req, res) => {
  try {
    const { customerId } = req.params;
    const customer = await Customer.findById(customerId);
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    res.json({
      success: true,
      data: customer
    });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching customer'
    });
  }
};

// Create customer
exports.createCustomer = async (req, res) => {
  try {
    const { customer_name, phone, email, address } = req.body;
    
    if (!customer_name) {
      return res.status(400).json({
        success: false,
        message: 'Customer name is required'
      });
    }
    
    // Validate phone format (Ghana phone numbers - 10 digits starting with 0, or +233)
    if (phone) {
      // Remove any spaces or dashes
      const cleanPhone = phone.replace(/[\s-]/g, '');
      
      // Check for valid Ghana phone format
      const ghanaPhoneRegex = /^(0[0-9]{9}|\+233[0-9]{9})$/;
      
      if (!ghanaPhoneRegex.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid phone number. Use format: 0123456789 or +233123456789'
        });
      }
      
      // Check for duplicate phone
      const existingCustomer = await Customer.findByPhone(cleanPhone);
      if (existingCustomer) {
        return res.status(400).json({
          success: false,
          message: 'A customer with this phone number already exists'
        });
      }
      
      // Normalize phone number to +233 format
      req.body.phone = cleanPhone.startsWith('+233') ? cleanPhone : '+233' + cleanPhone.substring(1);
    }
    
    const customerId = await Customer.create({
      customer_name,
      phone: req.body.phone,
      email,
      address
    });
    
    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: { customerId }
    });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating customer'
    });
  }
};

// Update customer
exports.updateCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { customer_name, phone, email, address } = req.body;
    
    const existingCustomer = await Customer.findById(customerId);
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    await Customer.update(customerId, {
      customer_name: customer_name || existingCustomer.customer_name,
      phone: phone || existingCustomer.phone,
      email: email || existingCustomer.email,
      address: address || existingCustomer.address
    });
    
    res.json({
      success: true,
      message: 'Customer updated successfully'
    });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating customer'
    });
  }
};

// Delete customer
exports.deleteCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    
    const existingCustomer = await Customer.findById(customerId);
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    await Customer.delete(customerId);
    
    res.json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting customer'
    });
  }
};

// Search customers
exports.searchCustomers = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }
    
    const customers = await Customer.search(q);
    res.json({
      success: true,
      data: customers
    });
  } catch (error) {
    console.error('Search customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching customers'
    });
  }
};

// Get top customers
exports.getTopCustomers = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const customers = await Customer.getTopCustomers(parseInt(limit));
    res.json({
      success: true,
      data: customers
    });
  } catch (error) {
    console.error('Get top customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top customers'
    });
  }
};

// Redeem loyalty points
exports.redeemPoints = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { points } = req.body;
    
    if (!points || points <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid points amount is required'
      });
    }
    
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }
    
    if (customer.loyalty_points < points) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient loyalty points'
      });
    }
    
    const newPoints = await Customer.updateLoyaltyPoints(customerId, -points);
    
    res.json({
      success: true,
      message: 'Points redeemed successfully',
      data: { remainingPoints: newPoints }
    });
  } catch (error) {
    console.error('Redeem points error:', error);
    res.status(500).json({
      success: false,
      message: 'Error redeeming points'
    });
  }
};
