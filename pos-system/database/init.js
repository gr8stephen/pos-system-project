const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const initDatabase = async () => {
  // First connect without database to create it
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  try {
    console.log('Creating database...');
    await connection.query('CREATE DATABASE IF NOT EXISTS pos_system');
    await connection.query('USE pos_system');

    // Read and execute schema
    console.log('Creating tables...');
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    
    // Split by semicolon and execute each statement
    const statements = schema.split(';').filter(stmt => stmt.trim());
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await connection.query(statement);
        } catch (e) {
          // Ignore duplicate key errors for existing tables
          if (!e.message.includes('Duplicate') && !e.message.includes('already exists')) {
            console.log('Statement error (ignored):', e.message.substring(0, 50));
          }
        }
      }
    }

    // Check if admin user exists
    const [users] = await connection.execute('SELECT * FROM users WHERE username = ?', ['admin']);
    
    if (users.length === 0) {
      console.log('Creating default admin user...');
      const passwordHash = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
        ['admin', passwordHash, 'System Administrator', 'admin']
      );
      console.log('Default admin user created. Username: admin, Password: admin123');
    } else {
      console.log('Admin user already exists');
    }

    // Add paystack_reference column to sales table if it doesn't exist
    try {
      await connection.query('ALTER TABLE sales ADD COLUMN paystack_reference VARCHAR(100) AFTER notes');
      console.log('Added paystack_reference column to sales table');
    } catch (e) {
      if (e.message.includes('Duplicate column')) {
        console.log('paystack_reference column already exists');
      }
    }

    // Check if there are sample products
    const [products] = await connection.execute('SELECT COUNT(*) as count FROM products');
    
    if (products[0].count === 0) {
      console.log('Adding sample products...');
      
      const sampleProducts = [
        ['Wireless Mouse', 'Electronics', 25.99, 50, 'ELEC001'],
        ['USB Keyboard', 'Electronics', 45.99, 30, 'ELEC002'],
        ['Headphones', 'Electronics', 79.99, 25, 'ELEC003'],
        ['Laptop Stand', 'Electronics', 35.00, 40, 'ELEC004'],
        ['Sandwich', 'Food & Beverages', 5.99, 100, 'FOOD001'],
        ['Coffee', 'Food & Beverages', 3.50, 200, 'FOOD002'],
        ['Bottled Water', 'Food & Beverages', 1.50, 300, 'FOOD003'],
        ['Energy Drink', 'Food & Beverages', 4.99, 80, 'FOOD004'],
        ['T-Shirt', 'Clothing', 19.99, 60, 'CLTH001'],
        ['Jeans', 'Clothing', 49.99, 40, 'CLTH002'],
        ['Notebook', 'Office Supplies', 2.99, 150, 'OFFC001'],
        ['Pen Set', 'Office Supplies', 8.99, 100, 'OFFC002'],
        ['Stapler', 'Office Supplies', 5.99, 50, 'OFFC003'],
        ['Paper Clips Box', 'Office Supplies', 1.99, 200, 'OFFC004'],
        ['Light Bulb', 'Household', 4.50, 75, 'HOM001'],
        ['Batteries Pack', 'Household', 6.99, 120, 'HOM002']
      ];

      for (const product of sampleProducts) {
        await connection.query(
          'INSERT INTO products (product_name, category, price, quantity, barcode) VALUES (?, ?, ?, ?, ?)',
          product
        );
      }
      console.log('Sample products added successfully');
    }

    // Check if there are grocery products
    const [groceryCheck] = await connection.execute('SELECT COUNT(*) as count FROM products WHERE category = ?', ['Groceries']);
    
    if (groceryCheck[0].count === 0) {
      console.log('Adding grocery products...');
      
      const groceryProducts = [
        ['Fresh Milk 1L', 'Groceries', 2.99, 100, 'GROC001'],
        ['White Bread', 'Groceries', 1.99, 80, 'GROC002'],
        ['Large Eggs (12pk)', 'Groceries', 3.49, 120, 'GROC003'],
        ['Butter 500g', 'Groceries', 4.99, 50, 'GROC004'],
        ['Cheddar Cheese', 'Groceries', 5.99, 40, 'GROC005'],
        ['Chicken Breast 1kg', 'Groceries', 8.99, 60, 'GROC006'],
        ['Ground Beef 500g', 'Groceries', 6.99, 45, 'GROC007'],
        ['Salmon Fillet', 'Groceries', 12.99, 25, 'GROC008'],
        ['Rice 5kg', 'Groceries', 7.99, 70, 'GROC009'],
        ['Pasta 500g', 'Groceries', 1.99, 90, 'GROC010'],
        ['Tomato Sauce', 'Groceries', 2.49, 85, 'GROC011'],
        ['Olive Oil 1L', 'Groceries', 8.99, 35, 'GROC012'],
        ['Sugar 1kg', 'Groceries', 1.49, 100, 'GROC013'],
        ['Salt 1kg', 'Groceries', 0.99, 110, 'GROC014'],
        ['Black Pepper', 'Groceries', 2.99, 75, 'GROC015'],
        ['Onions 1kg', 'Groceries', 1.29, 95, 'GROC016'],
        ['Potatoes 2kg', 'Groceries', 2.99, 80, 'GROC017'],
        ['Carrots 500g', 'Groceries', 0.99, 90, 'GROC018'],
        ['Apples 1kg', 'Groceries', 2.99, 70, 'GROC019'],
        ['Bananas 1kg', 'Groceries', 1.49, 85, 'GROC020'],
        ['Oranges 1kg', 'Groceries', 2.49, 65, 'GROC021'],
        ['Lemons 4pk', 'Groceries', 1.99, 60, 'GROC022'],
        ['Tomatoes 500g', 'Groceries', 1.79, 75, 'GROC023'],
        ['Lettuce', 'Groceries', 1.49, 50, 'GROC024'],
        ['Cucumber', 'Groceries', 0.99, 55, 'GROC025'],
        ['Yogurt 500g', 'Groceries', 3.99, 65, 'GROC026'],
        ['Orange Juice 1L', 'Groceries', 2.99, 80, 'GROC027'],
        ['Coffee Beans 250g', 'Groceries', 6.99, 40, 'GROC028'],
        ['Tea Bags 50pk', 'Groceries', 2.99, 90, 'GROC029'],
        ['Cereal Box', 'Groceries', 3.99, 55, 'GROC030'],
        ['Peanut Butter', 'Groceries', 3.49, 45, 'GROC031'],
        ['Jam 400g', 'Groceries', 2.99, 40, 'GROC032'],
        ['Honey 500g', 'Groceries', 4.99, 35, 'GROC033'],
        ['Frozen Pizza', 'Groceries', 5.99, 30, 'GROC034'],
        ['Ice Cream 1L', 'Groceries', 4.49, 40, 'GROC035'],
        ['Chips 150g', 'Groceries', 1.99, 100, 'GROC036'],
        ['Chocolate Bar', 'Groceries', 1.49, 120, 'GROC037'],
        ['Candy Pack', 'Groceries', 0.99, 150, 'GROC038'],
        ['Coca Cola 500ml', 'Groceries', 1.29, 200, 'GROC039'],
        ['Water Bottle 1L', 'Groceries', 0.79, 250, 'GROC040']
      ];

      for (const product of groceryProducts) {
        await connection.query(
          'INSERT INTO products (product_name, category, price, quantity, barcode) VALUES (?, ?, ?, ?, ?)',
          product
        );
      }
      console.log('Grocery products added successfully');
    }

    console.log('\n========================================');
    console.log('Database initialization complete!');
    console.log('========================================');
    console.log('Default login credentials:');
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('========================================\n');

  } catch (error) {
    console.error('Error initializing database:', error.message);
  } finally {
    await connection.end();
  }
};

// Run if called directly
if (require.main === module) {
  initDatabase();
}

module.exports = initDatabase;
