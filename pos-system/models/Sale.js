const { pool } = require('../config/database');

class Sale {
  // Create new sale
  static async create(saleData) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      const { 
        user_id, 
        customer_id, 
        items, 
        payment_method, 
        amount_paid, 
        discount_amount = 0,
        discount_percentage = 0,
        tax_rate = 0,
        notes,
        paystack_reference 
      } = saleData;
      
      // Calculate totals
      let subtotal = 0;
      for (const item of items) {
        subtotal += item.price * item.quantity;
      }
      
      // Calculate discount
      let discount = discount_amount;
      if (discount_percentage > 0) {
        discount += subtotal * (discount_percentage / 100);
      }
      
      // Calculate tax
      const taxableAmount = subtotal - discount;
      const tax = taxableAmount * tax_rate;
      
      // Calculate total
      const total = taxableAmount + tax;
      const change = Math.max(0, amount_paid - total);
      
      // Insert sale
      const [saleResult] = await connection.execute(
        `INSERT INTO sales 
         (sale_date, user_id, customer_id, total_amount, discount_amount, discount_percentage, tax_amount, payment_method, amount_paid, change_given, notes) 
         VALUES (NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [user_id, customer_id || null, total, discount, discount_percentage, tax, payment_method, amount_paid, change, notes || null]
      );
      
      const saleId = saleResult.insertId;
      
      // Insert sale items and update inventory
      for (const item of items) {
        const itemSubtotal = item.price * item.quantity;
        
        // Insert sale item
        await connection.execute(
          'INSERT INTO sales_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
          [saleId, item.product_id, item.quantity, item.price, itemSubtotal]
        );
        
        // Update product quantity
        const [product] = await connection.execute(
          'SELECT quantity FROM products WHERE product_id = ?',
          [item.product_id]
        );
        
        const newQuantity = product[0].quantity - item.quantity;
        await connection.execute(
          'UPDATE products SET quantity = ? WHERE product_id = ?',
          [newQuantity, item.product_id]
        );
        
        // Record inventory change
        await connection.execute(
          `INSERT INTO inventory 
           (product_id, operation_type, quantity_change, quantity_before, quantity_after, user_id, reference_id) 
           VALUES (?, 'sale', ?, ?, ?, ?, ?)`,
          [item.product_id, -item.quantity, product[0].quantity, newQuantity, user_id, saleId]
        );
      }
      
      // Insert payment record
      await connection.execute(
        'INSERT INTO payments (sale_id, payment_method, amount_paid, change_given) VALUES (?, ?, ?, ?)',
        [saleId, payment_method, amount_paid, change]
      );
      
      // Update customer loyalty points (1 point per $1 spent)
      if (customer_id) {
        const points = Math.floor(total);
        await connection.execute(
          'UPDATE customers SET loyalty_points = loyalty_points + ? WHERE customer_id = ?',
          [points, customer_id]
        );
      }
      
      await connection.commit();
      
      return {
        sale_id: saleId,
        total: total,
        change: change,
        tax: tax,
        discount: discount
      };
      
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Get sale by ID
  static async findById(saleId) {
    const [rows] = await pool.execute(
      `SELECT s.*, u.full_name as cashier_name, c.customer_name 
       FROM sales s 
       LEFT JOIN users u ON s.user_id = u.user_id 
       LEFT JOIN customers c ON s.customer_id = c.customer_id 
       WHERE s.sale_id = ?`,
      [saleId]
    );
    return rows[0];
  }

  // Get sale items
  static async getItems(saleId) {
    const [rows] = await pool.execute(
      `SELECT si.*, p.product_name, p.barcode 
       FROM sales_items si 
       JOIN products p ON si.product_id = p.product_id 
       WHERE si.sale_id = ?`,
      [saleId]
    );
    return rows;
  }

  // Get last sale by user
  static async getLastSaleByUser(userId) {
    const [rows] = await pool.execute(
      `SELECT s.*, u.full_name as cashier_name, c.customer_name 
       FROM sales s 
       LEFT JOIN users u ON s.user_id = u.user_id 
       LEFT JOIN customers c ON s.customer_id = c.customer_id 
       WHERE s.user_id = ?
       ORDER BY s.sale_date DESC 
       LIMIT 1`,
      [userId]
    );
    return rows[0];
  }

  // Get all sales
  static async getAll(filters = {}) {
    let query = `
      SELECT s.*, u.full_name as cashier_name, c.customer_name 
      FROM sales s 
      LEFT JOIN users u ON s.user_id = u.user_id 
      LEFT JOIN customers c ON s.customer_id = c.customer_id 
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.status) {
      query += ' AND s.status = ?';
      params.push(filters.status);
    }
    
    if (filters.user_id) {
      query += ' AND s.user_id = ?';
      params.push(filters.user_id);
    }
    
    if (filters.customer_id) {
      query += ' AND s.customer_id = ?';
      params.push(filters.customer_id);
    }
    
    if (filters.startDate) {
      query += ' AND s.sale_date >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      query += ' AND s.sale_date <= ?';
      params.push(filters.endDate);
    }
    
    query += ' ORDER BY s.sale_date DESC';
    
    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }
    
    const [rows] = await pool.query(query, params);
    return rows;
  }

  // Get sales with pagination
  static async getPaginated(page = 1, limit = 20, filters = {}) {
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (filters.status) {
      whereClause += ' AND s.status = ?';
      params.push(filters.status);
    }
    
    if (filters.startDate) {
      whereClause += ' AND s.sale_date >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      whereClause += ' AND s.sale_date <= ?';
      params.push(filters.endDate);
    }
    
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM sales s 
      ${whereClause}
    `;
    
    const [countResult] = await pool.execute(countQuery, params);
    
    const query = `
      SELECT s.*, u.full_name as cashier_name, c.customer_name 
      FROM sales s 
      LEFT JOIN users u ON s.user_id = u.user_id 
      LEFT JOIN customers c ON s.customer_id = c.customer_id 
      ${whereClause}
      ORDER BY s.sale_date DESC
      LIMIT ? OFFSET ?
    `;
    
    const [rows] = await pool.query(query, [...params, limit, offset]);
    
    return {
      sales: rows,
      total: countResult[0].total,
      page,
      limit,
      totalPages: Math.ceil(countResult[0].total / limit)
    };
  }

  // Refund sale
  static async refund(saleId, userId, reason) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Get sale items
      const [items] = await connection.execute(
        'SELECT * FROM sales_items WHERE sale_id = ?',
        [saleId]
      );
      
      // Restore inventory
      for (const item of items) {
        const [product] = await connection.execute(
          'SELECT quantity FROM products WHERE product_id = ?',
          [item.product_id]
        );
        
        const newQuantity = product[0].quantity + item.quantity;
        
        await connection.execute(
          'UPDATE products SET quantity = ? WHERE product_id = ?',
          [newQuantity, item.product_id]
        );
        
        await connection.execute(
          `INSERT INTO inventory 
           (product_id, operation_type, quantity_change, quantity_before, quantity_after, user_id, reason) 
           VALUES (?, 'return', ?, ?, ?, ?, ?)`,
          [item.product_id, item.quantity, product[0].quantity, newQuantity, userId, reason || 'Refund']
        );
      }
      
      // Update sale status
      await connection.execute(
        "UPDATE sales SET status = 'refunded' WHERE sale_id = ?",
        [saleId]
      );
      
      await connection.commit();
      return true;
      
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Get today's sales
  static async getTodaySales() {
    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(tax_amount), 0) as total_tax
       FROM sales 
       WHERE DATE(sale_date) = CURDATE() AND status = 'completed'`
    );
    return rows[0];
  }

  // Get sales summary
  static async getSalesSummary(startDate, endDate) {
    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(tax_amount), 0) as total_tax,
        payment_method,
        COUNT(*) as count
       FROM sales 
       WHERE DATE(sale_date) BETWEEN ? AND ? AND status = 'completed'
       GROUP BY payment_method`,
      [startDate, endDate]
    );
    return rows;
  }
}

module.exports = Sale;
