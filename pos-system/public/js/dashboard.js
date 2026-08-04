// WebPOS - Dashboard JavaScript

document.addEventListener('DOMContentLoaded', async () => {
  // Check auth first
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) return;
  
  // Load dashboard data
  loadDashboardStats();
  loadRecentSales();
  loadLowStock();
});

// Load dashboard statistics
async function loadDashboardStats() {
  const statsContainer = document.getElementById('dashboardStats');
  if (!statsContainer) return;
  
  try {
    const [todaySales, inventorySummary] = await Promise.all([
      API.get('/sales/today'),
      API.get('/inventory/summary')
    ]);
    
    const totalSales = todaySales.data?.total_sales || todaySales.data?.total || 0;
    const totalOrders = todaySales.data?.total_orders || 0;
    
    statsContainer.innerHTML = `
      <div class="stat-card">
        <div class="stat-card-icon blue">
          <span>💰</span>
        </div>
        <div class="stat-card-value">${formatCurrency(totalSales)}</div>
        <div class="stat-card-label">Today's Sales</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon green">
          <span>📦</span>
        </div>
        <div class="stat-card-value">${totalOrders}</div>
        <div class="stat-card-label">Orders Today</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon orange">
          <span>📊</span>
        </div>
        <div class="stat-card-value">${inventorySummary.data?.total_products || inventorySummary.data?.total || 0}</div>
        <div class="stat-card-label">Total Products</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon red">
          <span>⚠️</span>
        </div>
        <div class="stat-card-value">${inventorySummary.data?.low_stock_count || 0}</div>
        <div class="stat-card-label">Low Stock Items</div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading stats:', error);
    statsContainer.innerHTML = '<p class="text-danger">Error loading statistics</p>';
  }
}

// Load recent sales
async function loadRecentSales() {
  const salesContainer = document.getElementById('recentSales');
  if (!salesContainer) return;
  
  try {
    const response = await API.get('/sales?limit=5');
    const sales = response.data.sales || response.data;
    
    if (!sales || sales.length === 0) {
      salesContainer.innerHTML = '<p class="text-secondary">No recent sales</p>';
      return;
    }
    
    salesContainer.innerHTML = sales.map(sale => `
      <div class="activity-item">
        <div class="activity-icon sale">💵</div>
        <div class="activity-content">
          <div class="activity-title">
            ${sale.cashier_name || 'Unknown'} - ${formatCurrency(sale.total_amount)}
          </div>
          <div class="activity-time">${formatDateTime(sale.sale_date)}</div>
        </div>
        <span class="badge badge-${sale.payment_method === 'cash' ? 'success' : 'primary'}">
          ${sale.payment_method}
        </span>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading sales:', error);
    salesContainer.innerHTML = '<p class="text-danger">Error loading sales</p>';
  }
}

// Load low stock products
async function loadLowStock() {
  const lowStockContainer = document.getElementById('lowStock');
  if (!lowStockContainer) return;
  
  try {
    const response = await API.get('/inventory/low-stock?threshold=10');
    const products = response.data.products || response.data;
    
    if (!products || products.length === 0) {
      lowStockContainer.innerHTML = '<p class="text-secondary">All products are well stocked</p>';
      return;
    }
    
    lowStockContainer.innerHTML = products.slice(0, 5).map(product => `
      <div class="activity-item">
        <div class="activity-icon product">📦</div>
        <div class="activity-content">
          <div class="activity-title">${escapeHtml(product.product_name)}</div>
          <div class="activity-time">${product.quantity} units remaining</div>
        </div>
        <span class="badge badge-${product.quantity === 0 ? 'danger' : 'warning'}">
          ${product.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
        </span>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading low stock:', error);
    lowStockContainer.innerHTML = '<p class="text-danger">Error loading inventory</p>';
  }
}

// Export for global use
window.loadDashboardStats = loadDashboardStats;
window.loadRecentSales = loadRecentSales;
window.loadLowStock = loadLowStock;
