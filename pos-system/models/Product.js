const { pool } = require('../config/database');

class Product {
  // Get all products
  static async getAll(includeInactive = false) {
    const query = includeInactive 
      ? 'SELECT * FROM products ORDER BY product_name'
      : 'SELECT * FROM products WHERE is_active = TRUE ORDER BY product_name';
    const [rows] = await pool.execute(query);
    return rows;
  }

  // Find product by ID
  static async findById(productId) {
    const [rows] = await pool.execute(
      'SELECT * FROM products WHERE product_id = ?',
      [productId]
    );
    return rows[0];
  }

  // Find product by barcode
  static async findByBarcode(barcode) {
    const [rows] = await pool.execute(
      'SELECT * FROM products WHERE barcode = ? AND is_active = TRUE',
      [barcode]
    );
    return rows[0];
  }

  // Search products
  static async search(searchTerm) {
    const [rows] = await pool.execute(
      `SELECT * FROM products 
       WHERE is_active = TRUE 
       AND (product_name LIKE ? OR barcode LIKE ? OR category LIKE ?) 
       ORDER BY product_name`,
      [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`]
    );
    return rows;
  }

  // Get products by category
  static async getByCategory(category) {
    const [rows] = await pool.execute(
      'SELECT * FROM products WHERE category = ? AND is_active = TRUE ORDER BY product_name',
      [category]
    );
    return rows;
  }

  // Get all categories
  static async getCategories() {
    const [rows] = await pool.execute(
      'SELECT DISTINCT category FROM products WHERE is_active = TRUE ORDER BY category'
    );
    return rows.map(row => row.category);
  }

  // Create new product
  static async create(productData) {
    const { product_name, category, price, quantity = 0, barcode, supplier, description } = productData;
    
    const [result] = await pool.execute(
      `INSERT INTO products (product_name, category, price, quantity, barcode, supplier, description) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [product_name, category, price, quantity, barcode, supplier, description]
    );
    return result.insertId;
  }

  // Update product
  static async update(productId, productData) {
    const { product_name, category, price, barcode, supplier, description } = productData;
    
    await pool.execute(
      `UPDATE products 
       SET product_name = ?, category = ?, price = ?, barcode = ?, supplier = ?, description = ?
       WHERE product_id = ?`,
      [product_name, category, price, barcode, supplier, description, productId]
    );
    return true;
  }

  // Update stock quantity
  static async updateQuantity(productId, quantityChange, connection = null) {
    const poolToUse = connection || pool;
    
    // First get current quantity
    const [current] = await poolToUse.execute(
      'SELECT quantity FROM products WHERE product_id = ?',
      [productId]
    );
    
    if (current.length === 0) {
      throw new Error('Product not found');
    }
    
    const newQuantity = current[0].quantity + quantityChange;
    
    if (newQuantity < 0) {
      throw new Error('Insufficient stock');
    }
    
    await poolToUse.execute(
      'UPDATE products SET quantity = ? WHERE product_id = ?',
      [newQuantity, productId]
    );
    
    return newQuantity;
  }

  // Delete product (soft delete)
  static async delete(productId) {
    await pool.execute(
      'UPDATE products SET is_active = FALSE WHERE product_id = ?',
      [productId]
    );
    return true;
  }

  // Get low stock products
  static async getLowStock(threshold = 10) {
    const [rows] = await pool.execute(
      'SELECT * FROM products WHERE quantity <= ? AND is_active = TRUE ORDER BY quantity ASC',
      [threshold]
    );
    return rows;
  }

  // Get products with pagination
  static async getPaginated(page = 1, limit = 20, category = null, search = null) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM products WHERE is_active = TRUE';
    let countQuery = 'SELECT COUNT(*) as total FROM products WHERE is_active = TRUE';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      countQuery += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (product_name LIKE ? OR barcode LIKE ?)';
      countQuery += ' AND (product_name LIKE ? OR barcode LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY product_name LIMIT ? OFFSET ?';
    
    const [countResult] = await pool.execute(countQuery, params);
    const [rows] = await pool.query(query, [...params, limit, offset]);

    return {
      products: rows,
      total: countResult[0].total,
      page,
      limit,
      totalPages: Math.ceil(countResult[0].total / limit)
    };
  }
}

module.exports = Product;
