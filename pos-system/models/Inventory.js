const { pool } = require('../config/database');

class Inventory {
  // Record inventory change
  static async recordChange(inventoryData) {
    const { 
      product_id, 
      operation_type, 
      quantity_change, 
      user_id, 
      reason,
      reference_id 
    } = inventoryData;
    
    // Get current quantity
    const [product] = await pool.execute(
      'SELECT quantity FROM products WHERE product_id = ?',
      [product_id]
    );
    
    if (product.length === 0) {
      throw new Error('Product not found');
    }
    
    const quantityBefore = product[0].quantity;
    const quantityAfter = quantityBefore + quantity_change;
    
    if (quantityAfter < 0) {
      throw new Error('Insufficient stock');
    }
    
    // Update product quantity
    await pool.execute(
      'UPDATE products SET quantity = ? WHERE product_id = ?',
      [quantityAfter, product_id]
    );
    
    // Record inventory change
    const [result] = await pool.execute(
      `INSERT INTO inventory 
       (product_id, operation_type, quantity_change, quantity_before, quantity_after, reason, user_id, reference_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [product_id, operation_type, quantity_change, quantityBefore, quantityAfter, reason, user_id, reference_id]
    );
    
    return result.insertId;
  }

  // Get all inventory changes
  static async getAll(filters = {}) {
    let query = `
      SELECT i.*, p.product_name, p.barcode, u.full_name as user_name
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      JOIN users u ON i.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    
    if (filters.product_id) {
      query += ' AND i.product_id = ?';
      params.push(filters.product_id);
    }
    
    if (filters.operation_type) {
      query += ' AND i.operation_type = ?';
      params.push(filters.operation_type);
    }
    
    if (filters.startDate) {
      query += ' AND i.created_at >= ?';
      params.push(filters.startDate);
    }
    
    if (filters.endDate) {
      query += ' AND i.created_at <= ?';
      params.push(filters.endDate);
    }
    
    query += ' ORDER BY i.created_at DESC';
    
    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }
    
    const [rows] = await pool.query(query, params);
    return rows;
  }

  // Get inventory changes for a product
  static async getByProduct(productId, limit = 50) {
    const [rows] = await pool.query(
      `SELECT i.*, u.full_name as user_name
       FROM inventory i
       JOIN users u ON i.user_id = u.user_id
       WHERE i.product_id = ?
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [productId, limit]
    );
    return rows;
  }

  // Get low stock products
  static async getLowStock(threshold = 10) {
    const [rows] = await pool.execute(
      `SELECT p.*, 
        (SELECT operation_type FROM inventory WHERE product_id = p.product_id ORDER BY created_at DESC LIMIT 1) as last_operation
       FROM products p
       WHERE p.quantity <= ? AND p.is_active = TRUE
       ORDER BY p.quantity ASC`,
      [threshold]
    );
    return rows;
  }

  // Get inventory summary
  static async getSummary() {
    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_products,
        SUM(quantity) as total_units,
        SUM(price * quantity) as total_value,
        COUNT(CASE WHEN quantity <= 10 THEN 1 END) as low_stock_count,
        COUNT(CASE WHEN quantity = 0 THEN 1 END) as out_of_stock_count
       FROM products
       WHERE is_active = TRUE`
    );
    return rows[0];
  }

  // Adjust stock
  static async adjustStock(productId, quantityChange, userId, reason) {
    const operationType = quantityChange > 0 ? 'add' : 'remove';
    return await this.recordChange({
      product_id: productId,
      operation_type: operationType,
      quantity_change: quantityChange,
      user_id: userId,
      reason: reason
    });
  }

  // Get recent inventory changes
  static async getRecent(limit = 20) {
    const [rows] = await pool.query(
      `SELECT i.*, p.product_name, p.barcode, u.full_name as user_name
       FROM inventory i
       JOIN products p ON i.product_id = p.product_id
       JOIN users u ON i.user_id = u.user_id
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }
}

module.exports = Inventory;
