const { pool } = require('../config/database');

// Get daily sales report
exports.getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    const [sales] = await pool.execute(
      `SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(tax_amount), 0) as total_tax
       FROM sales 
       WHERE DATE(sale_date) = ? AND status = 'completed'`,
      [targetDate]
    );
    
    const [topProducts] = await pool.execute(
      `SELECT p.product_name, p.category, SUM(si.quantity) as total_quantity, SUM(si.subtotal) as total_sales
       FROM sales_items si
       JOIN sales s ON si.sale_id = s.sale_id
       JOIN products p ON si.product_id = p.product_id
       WHERE DATE(s.sale_date) = ? AND s.status = 'completed'
       GROUP BY p.product_id
       ORDER BY total_quantity DESC
       LIMIT 10`,
      [targetDate]
    );
    
    const [byPayment] = await pool.execute(
      `SELECT payment_method, COUNT(*) as count, SUM(amount_paid) as total
       FROM sales
       WHERE DATE(sale_date) = ? AND status = 'completed'
       GROUP BY payment_method`,
      [targetDate]
    );
    
    res.json({
      success: true,
      data: {
        date: targetDate,
        summary: sales[0],
        topProducts,
        byPaymentMethod: byPayment
      }
    });
  } catch (error) {
    console.error('Daily report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating daily report'
    });
  }
};

// Get weekly sales report
exports.getWeeklyReport = async (req, res) => {
  try {
    const [dailySales] = await pool.execute(
      `SELECT 
        DATE(sale_date) as date,
        COUNT(*) as orders,
        SUM(total_amount) as sales
       FROM sales
       WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
         AND status = 'completed'
       GROUP BY DATE(sale_date)
       ORDER BY date`
    );
    
    const [summary] = await pool.execute(
      `SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(tax_amount), 0) as total_tax
       FROM sales
       WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
         AND status = 'completed'`
    );
    
    res.json({
      success: true,
      data: {
        dailySales,
        summary: summary[0]
      }
    });
  } catch (error) {
    console.error('Weekly report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating weekly report'
    });
  }
};

// Get product performance report
exports.getProductReport = async (req, res) => {
  try {
    const { startDate, endDate, limit = 20 } = req.query;
    
    let dateFilter = '';
    const params = [];
    
    if (startDate && endDate) {
      dateFilter = 'WHERE s.sale_date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    } else if (startDate) {
      dateFilter = 'WHERE s.sale_date >= ?';
      params.push(startDate);
    } else if (endDate) {
      dateFilter = 'WHERE s.sale_date <= ?';
      params.push(endDate);
    } else {
      dateFilter = 'WHERE s.sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)';
    }
    
    const [products] = await pool.execute(
      `SELECT 
        p.product_id,
        p.product_name,
        p.category,
        p.price,
        COALESCE(SUM(si.quantity), 0) as total_sold,
        COALESCE(SUM(si.subtotal), 0) as total_revenue,
        COALESCE(p.quantity, 0) as current_stock
       FROM products p
       LEFT JOIN sales_items si ON p.product_id = si.product_id
       LEFT JOIN sales s ON si.sale_id = s.sale_id AND s.status = 'completed'
       ${dateFilter}
       GROUP BY p.product_id
       ORDER BY total_sold DESC
       LIMIT ?`,
      [...params, parseInt(limit)]
    );
    
    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Product report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating product report'
    });
  }
};

// Get inventory report
exports.getInventoryReport = async (req, res) => {
  try {
    const [inventory] = await pool.execute(
      `SELECT 
        p.product_id,
        p.product_name,
        p.category,
        p.price,
        p.quantity as stock,
        (p.price * p.quantity) as stock_value,
        CASE 
          WHEN p.quantity <= 10 THEN 'Low Stock'
          WHEN p.quantity = 0 THEN 'Out of Stock'
          ELSE 'In Stock'
        END as status
       FROM products p
       WHERE p.is_active = TRUE
       ORDER BY p.quantity ASC`
    );
    
    const [summary] = await pool.execute(
      `SELECT 
        COUNT(*) as total_products,
        SUM(quantity) as total_units,
        SUM(price * quantity) as total_value,
        COUNT(CASE WHEN quantity <= 10 THEN 1 END) as low_stock_count,
        COUNT(CASE WHEN quantity = 0 THEN 1 END) as out_of_stock_count
       FROM products
       WHERE is_active = TRUE`
    );
    
    res.json({
      success: true,
      data: {
        inventory,
        summary: summary[0]
      }
    });
  } catch (error) {
    console.error('Inventory report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating inventory report'
    });
  }
};

// Get cashier performance report
exports.getCashierReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = '';
    const params = [];
    
    if (startDate && endDate) {
      dateFilter = 'WHERE s.sale_date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    } else {
      dateFilter = 'WHERE s.sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)';
    }
    
    const [cashiers] = await pool.execute(
      `SELECT 
        u.user_id,
        u.full_name,
        u.role,
        COUNT(s.sale_id) as total_orders,
        COALESCE(SUM(s.total_amount), 0) as total_sales,
        COALESCE(AVG(s.total_amount), 0) as avg_order_value
       FROM users u
       LEFT JOIN sales s ON u.user_id = s.user_id AND s.status = 'completed'
       ${dateFilter}
       GROUP BY u.user_id
       ORDER BY total_sales DESC`,
      params
    );
    
    res.json({
      success: true,
      data: cashiers
    });
  } catch (error) {
    console.error('Cashier report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating cashier report'
    });
  }
};

// Get sales by category report
exports.getCategoryReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = 'WHERE s.sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND s.status = \'completed\'';
    const params = [];
    
    if (startDate && endDate) {
      dateFilter = 'WHERE s.sale_date BETWEEN ? AND ? AND s.status = ?';
      params.push(startDate, endDate, 'completed');
    }
    
    const [categories] = await pool.execute(
      `SELECT 
        p.category,
        COUNT(*) as total_orders,
        SUM(si.quantity) as total_items,
        SUM(si.subtotal) as total_sales
       FROM sales_items si
       JOIN sales s ON si.sale_id = s.sale_id
       JOIN products p ON si.product_id = p.product_id
       ${dateFilter}
       GROUP BY p.category
       ORDER BY total_sales DESC`,
      params
    );
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Category report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating category report'
    });
  }
};
