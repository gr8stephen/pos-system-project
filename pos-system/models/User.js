const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  // Find user by username
  static async findByUsername(username) {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE username = ? AND is_active = TRUE',
      [username]
    );
    return rows[0];
  }

  // Find user by ID
  static async findById(userId) {
    const [rows] = await pool.execute(
      'SELECT user_id, username, full_name, role, created_at, last_login FROM users WHERE user_id = ? AND is_active = TRUE',
      [userId]
    );
    return rows[0];
  }

  // Create new user
  static async create(userData) {
    const { username, password, full_name, role = 'cashier' } = userData;
    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      [username, passwordHash, full_name, role]
    );
    return result.insertId;
  }

  // Update user
  static async update(userId, userData) {
    const { full_name, role } = userData;
    
    await pool.execute(
      'UPDATE users SET full_name = ?, role = ? WHERE user_id = ?',
      [full_name, role, userId]
    );
    return true;
  }

  // Update password
  static async updatePassword(userId, newPassword) {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.execute(
      'UPDATE users SET password_hash = ? WHERE user_id = ?',
      [passwordHash, userId]
    );
    return true;
  }

  // Update last login
  static async updateLastLogin(userId) {
    await pool.execute(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = ?',
      [userId]
    );
  }

  // Delete user (soft delete)
  static async delete(userId) {
    await pool.execute(
      'UPDATE users SET is_active = FALSE WHERE user_id = ?',
      [userId]
    );
    return true;
  }

  // Get all users
  static async getAll() {
    const [rows] = await pool.execute(
      'SELECT user_id, username, full_name, role, created_at, last_login FROM users WHERE is_active = TRUE ORDER BY created_at DESC'
    );
    return rows;
  }

  // Verify password
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}

module.exports = User;
