const { pool } = require('../config/database');

class Customer {
  // Get all customers
  static async getAll(includeInactive = false) {
    const query = includeInactive
      ? 'SELECT * FROM customers ORDER BY customer_name'
      : 'SELECT * FROM customers WHERE is_active = TRUE ORDER BY customer_name';
    const [rows] = await pool.execute(query);
    return rows;
  }

  // Find customer by ID
  static async findById(customerId) {
    const [rows] = await pool.execute(
      'SELECT * FROM customers WHERE customer_id = ?',
      [customerId]
    );
    return rows[0];
  }

  // Find customer by phone
  static async findByPhone(phone) {
    const [rows] = await pool.execute(
      'SELECT * FROM customers WHERE phone = ? AND is_active = TRUE',
      [phone]
    );
    return rows[0];
  }

  // Find customer by email
  static async findByEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM customers WHERE email = ? AND is_active = TRUE',
      [email]
    );
    return rows[0];
  }

  // Search customers
  static async search(searchTerm) {
    const [rows] = await pool.execute(
      `SELECT * FROM customers 
       WHERE is_active = TRUE 
       AND (customer_name LIKE ? OR phone LIKE ? OR email LIKE ?) 
       ORDER BY customer_name`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]
    );
    return rows;
  }

  // Create new customer
  static async create(customerData) {
    const { customer_name, phone, email, address } = customerData;
    
    const [result] = await pool.execute(
      'INSERT INTO customers (customer_name, phone, email, address) VALUES (?, ?, ?, ?)',
      [customer_name, phone, email, address]
    );
    return result.insertId;
  }

  // Update customer
  static async update(customerId, customerData) {
    const { customer_name, phone, email, address } = customerData;
    
    await pool.execute(
      'UPDATE customers SET customer_name = ?, phone = ?, email = ?, address = ? WHERE customer_id = ?',
      [customer_name, phone, email, address, customerId]
    );
    return true;
  }

  // Update loyalty points
  static async updateLoyaltyPoints(customerId, pointsChange) {
    // Get current points
    const [current] = await pool.execute(
      'SELECT loyalty_points FROM customers WHERE customer_id = ?',
      [customerId]
    );
    
    if (current.length === 0) {
      throw new Error('Customer not found');
    }
    
    const newPoints = Math.max(0, current[0].loyalty_points + pointsChange);
    
    await pool.execute(
      'UPDATE customers SET loyalty_points = ? WHERE customer_id = ?',
      [newPoints, customerId]
    );
    
    return newPoints;
  }

  // Delete customer (soft delete)
  static async delete(customerId) {
    await pool.execute(
      'UPDATE customers SET is_active = FALSE WHERE customer_id = ?',
      [customerId]
    );
    return true;
  }

  // Get purchase history
  static async getPurchaseHistory(customerId, limit = 10) {
    const [rows] = await pool.query(
      `SELECT s.*, u.full_name as cashier_name 
       FROM sales s 
       JOIN users u ON s.user_id = u.user_id 
       WHERE s.customer_id = ? AND s.status = 'completed'
       ORDER BY s.sale_date DESC 
       LIMIT ?`,
      [customerId, limit]
    );
    return rows;
  }

  // Get total spent
  static async getTotalSpent(customerId) {
    const [rows] = await pool.execute(
      `SELECT SUM(total_amount) as total FROM sales 
       WHERE customer_id = ? AND status = 'completed'`,
      [customerId]
    );
    return rows[0].total || 0;
  }

  // Get customers with pagination
  static async getPaginated(page = 1, limit = 20, search = null) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM customers WHERE is_active = TRUE';
    let countQuery = 'SELECT COUNT(*) as total FROM customers WHERE is_active = TRUE';
    const params = [];

    if (search) {
      query += ' AND (customer_name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      countQuery += ' AND (customer_name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY customer_name LIMIT ? OFFSET ?';
    
    const [countResult] = await pool.execute(countQuery, params);
    const [rows] = await pool.query(query, [...params, limit, offset]);

    return {
      customers: rows,
      total: countResult[0].total,
      page,
      limit,
      totalPages: Math.ceil(countResult[0].total / limit)
    };
  }

  // Get top customers by sales
  static async getTopCustomers(limit = 10) {
    const [rows] = await pool.query(
      `SELECT c.*, COUNT(s.sale_id) as total_orders, SUM(s.total_amount) as total_spent
       FROM customers c
       LEFT JOIN sales s ON c.customer_id = s.customer_id AND s.status = 'completed'
       WHERE c.is_active = TRUE
       GROUP BY c.customer_id
       ORDER BY total_spent DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }
}

module.exports = Customer;
