// WebPOS - Products Management JavaScript

let currentPage = 1;
let totalPages = 1;
let editingProductId = null;

document.addEventListener('DOMContentLoaded', async () => {
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) return;
  
  await loadProducts();
  await loadCategories();
  setupEventListeners();
});

// Load products
async function loadProducts() {
  const tableBody = document.getElementById('productsTableBody');
  if (!tableBody) return;
  
  showLoading(tableBody);
  
  try {
    const search = document.getElementById('searchInput')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    
    let url = `/products?page=${currentPage}&limit=10`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    
    const response = await API.get(url);
    
    renderProducts(response.data.products);
    renderPagination(response.data);
  } catch (error) {
    console.error('Error loading products:', error);
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-danger">Error loading products</td></tr>';
  }
}

// Render products table
function renderProducts(products) {
  const tableBody = document.getElementById('productsTableBody');
  if (!tableBody) return;
  
  if (products.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center">No products found</td></tr>';
    return;
  }
  
  tableBody.innerHTML = products.map(product => `
    <tr>
      <td>${product.product_id}</td>
      <td>${escapeHtml(product.product_name)}</td>
      <td>${escapeHtml(product.category)}</td>
      <td>${formatCurrency(product.price)}</td>
      <td>
        <span class="badge ${product.quantity <= 10 ? 'badge-warning' : 'badge-success'}">
          ${product.quantity}
        </span>
      </td>
      <td>${product.barcode || '-'}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editProduct(${product.product_id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.product_id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

// Render pagination
function renderPagination(data) {
  const pagination = document.getElementById('pagination');
  if (!pagination) return;
  
  totalPages = data.totalPages;
  currentPage = data.page;
  
  let html = `
    <button class="pagination-btn" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>Prev</button>
  `;
  
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      html += `<span class="pagination-btn">...</span>`;
    }
  }
  
  html += `
    <button class="pagination-btn" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Next</button>
  `;
  
  pagination.innerHTML = html;
}

// Go to page
function goToPage(page) {
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  loadProducts();
}

// Load categories
async function loadCategories() {
  const categorySelect = document.getElementById('productCategory');
  if (!categorySelect) return;
  
  try {
    const response = await API.get('/products/categories');
    categorySelect.innerHTML = response.data.map(cat => `<option value="${cat}">${cat}</option>`).join('');
  } catch (error) {
    console.error('Error loading categories:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Search
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(() => {
      currentPage = 1;
      loadProducts();
    }, 300));
  }
  
  // Add product button
  const addBtn = document.getElementById('addProductBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      editingProductId = null;
      document.getElementById('productModalTitle').textContent = 'Add Product';
      document.getElementById('productForm').reset();
      showModal('productModal');
    });
  }
  
  // Product form
  const productForm = document.getElementById('productForm');
  if (productForm) {
    productForm.addEventListener('submit', handleProductSubmit);
  }
  
  // Save product button
  const saveBtn = document.getElementById('saveProductBtn');
  if (saveBtn) {
    saveBtn.addEventListener('click', handleProductSubmit);
  }
}

// Handle product submit
async function handleProductSubmit(e) {
  e.preventDefault();
  
  const form = document.getElementById('productForm');
  const formData = new FormData(form);
  
  const productData = {
    product_name: formData.get('product_name'),
    category: formData.get('category'),
    price: parseFloat(formData.get('price')),
    quantity: parseInt(formData.get('quantity') || 0),
    barcode: formData.get('barcode') || null,
    supplier: formData.get('supplier') || null,
    description: formData.get('description') || null
  };
  
  const saveBtn = document.getElementById('saveProductBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';
  
  try {
    if (editingProductId) {
      await API.put(`/products/${editingProductId}`, productData);
      showAlert('Product updated successfully', 'success');
    } else {
      await API.post('/products', productData);
      showAlert('Product created successfully', 'success');
    }
    
    hideModal('productModal');
    loadProducts();
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save';
  }
}

// Edit product
async function editProduct(productId) {
  try {
    const response = await API.get(`/products/${productId}`);
    const product = response.data;
    
    editingProductId = productId;
    document.getElementById('productModalTitle').textContent = 'Edit Product';
    document.getElementById('productId').value = product.product_id;
    document.getElementById('productName').value = product.product_name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productQuantity').value = product.quantity;
    document.getElementById('productBarcode').value = product.barcode || '';
    document.getElementById('productSupplier').value = product.supplier || '';
    document.getElementById('productDescription').value = product.description || '';
    
    showModal('productModal');
  } catch (error) {
    showAlert('Error loading product', 'error');
  }
}

// Delete product
async function deleteProduct(productId) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  
  try {
    await API.delete(`/products/${productId}`);
    showAlert('Product deleted successfully', 'success');
    loadProducts();
  } catch (error) {
    showAlert(error.message, 'error');
  }
}

// Make functions globally available
window.goToPage = goToPage;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
