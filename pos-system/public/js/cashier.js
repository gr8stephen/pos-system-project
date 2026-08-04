// WebPOS - Cashier POS JavaScript

let cart = [];
let products = [];
let currentCustomer = null;
let selectedCategory = null;
let selectedPaymentMethod = 'cash';
let currentSaleData = null;
let currentPaymentReference = null;

const TAX_RATE = 0.1;
const STORE_NAME = 'SmartPOS Store';
const STORE_ADDRESS = '123 Market Street, Accra';
const STORE_PHONE = '+233 20 123 4567';

// Generate unique receipt ID
function generateReceiptId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RCP-${timestamp}-${random}`;
}

document.addEventListener('DOMContentLoaded', async () => {
  const isAuthenticated = await checkAuth();
  if (!isAuthenticated) return;
  
  // Load products
  await loadProducts();
  await loadCategories();
  
  // Setup event listeners
  setupEventListeners();
  
  // Initialize payment method UI
  const paymentMethodSelect = document.getElementById('paymentMethod');
  if (paymentMethodSelect) {
    selectedPaymentMethod = paymentMethodSelect.value;
    updatePaymentMethodUI();
  }
  
  // Focus barcode input
  const barcodeInput = document.getElementById('barcodeInput');
  if (barcodeInput) {
    barcodeInput.focus();
  }
});

// Update payment method UI based on selected method
function updatePaymentMethodUI() {
  const amountPaidInput = document.getElementById('amountPaid');
  const quickCashDiv = document.querySelector('.quick-cash');
  
  if (selectedPaymentMethod === 'cash') {
    if (amountPaidInput) amountPaidInput.style.display = 'block';
    if (quickCashDiv) quickCashDiv.style.display = 'flex';
  } else {
    if (amountPaidInput) amountPaidInput.style.display = 'none';
    if (quickCashDiv) quickCashDiv.style.display = 'none';
  }
}

// Load products
async function loadProducts() {
  const productGrid = document.getElementById('productGrid');
  if (!productGrid) return;
  
  try {
    console.log('Loading products from /products...');
    // Load all products without pagination for POS
    const response = await API.get('/products?page=1&limit=1000');
    console.log('Products API response:', response);
    
    if (!response.success) {
      console.error('API returned error:', response.message);
      showAlert('Error: ' + response.message, 'error');
      return;
    }
    
    products = response.data.products || response.data;
    console.log('Products loaded:', products.length);
    renderProducts(products);
  } catch (error) {
    console.error('Error loading products:', error);
    showAlert('Error loading products: ' + error.message, 'error');
  }
}

// Load categories
async function loadCategories() {
  const categoryContainer = document.getElementById('categoryFilter');
  if (!categoryContainer) return;
  
  try {
    const response = await API.get('/products/categories');
    const categories = ['All', ...response.data];
    
    categoryContainer.innerHTML = categories.map(cat => `
      <button class="category-btn ${cat === 'All' ? 'active' : ''}" data-category="${cat}">
        ${cat}
      </button>
    `).join('');
    
    // Add click handlers
    categoryContainer.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        categoryContainer.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedCategory = btn.dataset.category === 'All' ? null : btn.dataset.category;
        filterProducts();
      });
    });
  } catch (error) {
    console.error('Error loading categories:', error);
  }
}

// Render products
function renderProducts(productsToRender) {
  const productGrid = document.getElementById('productGrid');
  if (!productGrid) return;
  
  if (productsToRender.length === 0) {
    productGrid.innerHTML = '<p class="text-secondary">No products found</p>';
    return;
  }
  
  productGrid.innerHTML = productsToRender.map(product => `
    <div class="product-card ${product.quantity === 0 ? 'out-of-stock' : ''}" 
         data-id="${product.product_id}"
         data-name="${escapeHtml(product.product_name)}"
         data-price="${product.price}"
         data-stock="${product.quantity}"
         onclick="addToCart(${product.product_id})">
      <div class="product-card-image">📦</div>
      <div class="product-card-name">${escapeHtml(product.product_name)}</div>
      <div class="product-card-price">${formatCurrency(product.price)}</div>
      <div class="product-card-stock">Stock: ${product.quantity}</div>
    </div>
  `).join('');
}

// Filter products
function filterProducts() {
  let filtered = products;
  
  if (selectedCategory && selectedCategory !== 'All') {
    filtered = filtered.filter(p => p.category === selectedCategory);
  }
  
  const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
  if (searchTerm) {
    filtered = filtered.filter(p => 
      p.product_name.toLowerCase().includes(searchTerm) || 
      (p.barcode && p.barcode.toLowerCase().includes(searchTerm)) ||
      (p.category && p.category.toLowerCase().includes(searchTerm))
    );
  }
  
  renderProducts(filtered);
}

// Add to cart
function addToCart(productId) {
  const product = products.find(p => p.product_id === productId);
  
  if (!product) {
    showAlert('Product not found', 'error');
    return;
  }
  
  if (product.quantity === 0) {
    showAlert('Product is out of stock', 'warning');
    return;
  }
  
  // Check if already in cart
  const existingItem = cart.find(item => item.product_id === productId);
  
  if (existingItem) {
    if (existingItem.quantity >= product.quantity) {
      showAlert('Not enough stock available', 'warning');
      return;
    }
    existingItem.quantity++;
  } else {
    cart.push({
      product_id: product.product_id,
      product_name: product.product_name,
      price: product.price,
      quantity: 1
    });
  }
  
  renderCart();
  showAlert(`${product.product_name} added to cart`, 'success');
}

// Remove from cart
function removeFromCart(productId) {
  cart = cart.filter(item => item.product_id !== productId);
  renderCart();
}

// Update quantity
function updateQuantity(productId, change) {
  const item = cart.find(i => i.product_id === productId);
  if (!item) return;
  
  const product = products.find(p => p.product_id === productId);
  const newQty = item.quantity + change;
  
  if (newQty < 1) {
    removeFromCart(productId);
    return;
  }
  
  if (newQty > product.quantity) {
    showAlert('Not enough stock available', 'warning');
    return;
  }
  
  item.quantity = newQty;
  renderCart();
}

// Render cart
function renderCart() {
  const cartItems = document.getElementById('cartItems');
  const cartCount = document.getElementById('cartCount');
  const cartEmpty = document.getElementById('cartEmpty');
  
  if (!cartItems) return;
  
  if (cart.length === 0) {
    cartItems.innerHTML = '';
    if (cartEmpty) cartEmpty.classList.remove('hidden');
    if (cartCount) cartCount.textContent = '0';
    updateCartSummary();
    return;
  }
  
  if (cartEmpty) cartEmpty.classList.add('hidden');
  if (cartCount) cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(item.product_name)}</div>
        <div class="cart-item-price">${formatCurrency(item.price)}</div>
      </div>
      <div class="cart-item-qty">
        <button class="qty-btn" onclick="updateQuantity(${item.product_id}, -1)">−</button>
        <span class="qty-value">${item.quantity}</span>
        <button class="qty-btn" onclick="updateQuantity(${item.product_id}, 1)">+</button>
      </div>
      <div class="cart-item-total">${formatCurrency(item.price * item.quantity)}</div>
      <div class="cart-item-remove" onclick="removeFromCart(${item.product_id})">×</div>
    </div>
  `).join('');
  
  updateCartSummary();
}

// Update cart summary
function updateCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discount = parseFloat(document.getElementById('discountInput')?.value) || 0;
  const taxableAmount = subtotal - discount;
  const tax = taxableAmount * TAX_RATE;
  const total = taxableAmount + tax;
  
  document.getElementById('subtotal').textContent = formatCurrency(subtotal);
  document.getElementById('discount').textContent = formatCurrency(-discount);
  document.getElementById('tax').textContent = formatCurrency(tax);
  document.getElementById('total').textContent = formatCurrency(total);
  
  return { subtotal, tax, total };
}

// Complete sale - called by PAY NOW button
async function completeSale() {
  if (cart.length === 0) {
    showAlert('Cart is empty', 'warning');
    return;
  }

  const cartTotals = updateCartSummary();
  const total = cartTotals.total;
  const subtotal = cartTotals.subtotal;
  const tax = cartTotals.tax;
  const discountAmount = parseFloat(document.getElementById('discountInput')?.value) || 0;

  // Handle Card and Mobile Money payments via Paystack
  if (selectedPaymentMethod === 'card' || selectedPaymentMethod === 'mobile_money') {
    await processPaystackPayment(cartTotals, discountAmount);
    return;
  }

  // Handle Cash payments (existing logic)
  const amountPaid = parseFloat(document.getElementById('amountPaid')?.value) || 0;
  
  if (amountPaid < total) {
    showAlert('Insufficient payment amount. Please enter amount greater than or equal to total.', 'warning');
    return;
  }

  const submitBtn = document.getElementById('payBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';
  }

  try {
    const response = await API.post('/sales', {
      items: cart,
      customer_id: currentCustomer?.customer_id || null,
      payment_method: selectedPaymentMethod,
      amount_paid: amountPaid,
      discount_amount: discountAmount
    });
    
    if (response.success) {
      const change = amountPaid - total;
      const receiptId = generateReceiptId();
      currentSaleData = {
        receipt_id: receiptId,
        sale_id: response.data.sale_id,
        items: [...cart],
        subtotal: subtotal,
        discount: discountAmount,
        tax: tax,
        total: total,
        payment_method: selectedPaymentMethod,
        amount_paid: amountPaid,
        change: change,
        sale_date: new Date()
      };
      
      localStorage.setItem('lastSaleId', response.data.sale_id);
      
      showAlert(`Payment successful! Change: ${formatCurrency(change)}`, 'success');
      showReceiptModal(currentSaleData);
      
      cart = [];
      currentCustomer = null;
      renderCart();
      
      document.getElementById('amountPaid').value = '';
      document.getElementById('discountInput').value = '';
      updateCartSummary();
    }
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '✓ COMPLETE SALE';
    }
  }
}

// Process Paystack payment for card or mobile money
async function processPaystackPayment(cartTotals, discountAmount) {
  const submitBtn = document.getElementById('payBtn');
  
  const { subtotal, tax, total } = cartTotals;
  
  // Get customer email (for demo, use a placeholder)
  const customerEmail = 'customer@example.com';
  
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Initializing Payment...';
  }

  try {
    // Initialize Paystack payment
    const initResponse = await API.post('/payment/initialize', {
      email: customerEmail,
      amount: total,
      currency: 'GHS',
      metadata: {
        cartItems: cart,
        discountAmount: discountAmount,
        paymentMethod: selectedPaymentMethod
      }
    });

    if (!initResponse.success) {
      throw new Error(initResponse.message || 'Failed to initialize payment');
    }

    currentPaymentReference = initResponse.data.reference;

    // Open Paystack checkout in a popup/modal
    const paymentWindow = window.open(
      initResponse.data.authorizationUrl,
      'PaystackPayment',
      'width=600,height=700,scrollbars=yes'
    );

    // Poll for payment verification
    const paymentVerified = await pollPaymentVerification(initResponse.data.reference);

    if (paymentVerified) {
      // Complete the sale after successful payment
      const response = await API.post('/sales', {
        items: cart,
        customer_id: currentCustomer?.customer_id || null,
        payment_method: selectedPaymentMethod,
        amount_paid: total,
        discount_amount: discountAmount,
        paystack_reference: initResponse.data.reference
      });

      if (response.success) {
        const receiptId = generateReceiptId();
        currentSaleData = {
          receipt_id: receiptId,
          sale_id: response.data.sale_id,
          items: [...cart],
          subtotal: subtotal,
          discount: discountAmount,
          tax: tax,
          total: total,
          payment_method: selectedPaymentMethod,
          amount_paid: total,
          change: 0,
          sale_date: new Date()
        };

        localStorage.setItem('lastSaleId', response.data.sale_id);
        
        showAlert('Payment successful!', 'success');
        showReceiptModal(currentSaleData);
        
        cart = [];
        currentCustomer = null;
        renderCart();
        
        document.getElementById('discountInput').value = '';
        updateCartSummary();
      }
    }
  } catch (error) {
    showAlert(error.message || 'Payment failed. Please try again.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '✓ COMPLETE SALE';
    }
  }
}

// Poll for payment verification
async function pollPaymentVerification(reference, maxAttempts = 30) {
  let attempts = 0;
  
  return new Promise((resolve) => {
    const pollInterval = setInterval(async () => {
      attempts++;
      
      try {
        const verifyResponse = await API.post('/payment/verify', { reference });
        
        if (verifyResponse.success && verifyResponse.data.verified) {
          clearInterval(pollInterval);
          resolve(true);
          return;
        }
        
        // Check if payment window was closed
        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          showAlert('Payment verification timeout. Please check your payment status.', 'warning');
          resolve(false);
        }
      } catch (error) {
        console.error('Payment verification error:', error);
      }
    }, 2000);
  });
}

// Show receipt modal
function showReceiptModal(saleData) {
  const modal = document.getElementById('receiptModal');
  const preview = document.getElementById('receiptPreview');
  
  if (!modal || !preview) return;
  
  // Generate receipt HTML
  const receiptHtml = `
    <div class="pos-receipt">
      <div class="receipt-header">
        <div class="store-logo">🏪</div>
        <div class="store-name">${STORE_NAME}</div>
        <div class="store-address">${STORE_ADDRESS}</div>
        <div class="store-phone">${STORE_PHONE}</div>
      </div>
      
      <div class="receipt-info">
        <div>Date: ${formatDateTime(saleData.sale_date)}</div>
        <div>Receipt #: ${saleData.receipt_id || saleData.sale_id}</div>
        <div>Cashier: ${localStorage.getItem('userName') || 'Cashier'}</div>
      </div>
      
      <div class="receipt-divider"></div>
      
      <div class="receipt-items">
        ${saleData.items.map(item => `
          <div class="receipt-item">
            <div class="item-name">${escapeHtml(item.product_name)}</div>
            <div class="item-details">
              <span>${item.quantity} × ${formatCurrency(item.price)}</span>
              <span class="item-total">${formatCurrency(item.price * item.quantity)}</span>
            </div>
          </div>
        `).join('')}
      </div>
      
      <div class="receipt-divider"></div>
      
      <div class="receipt-totals">
        <div class="total-row">
          <span>Subtotal</span>
          <span>${formatCurrency(saleData.subtotal)}</span>
        </div>
        ${saleData.discount > 0 ? `
        <div class="total-row">
          <span>Discount</span>
          <span>-${formatCurrency(saleData.discount)}</span>
        </div>
        ` : ''}
        <div class="total-row">
          <span>Tax (10%)</span>
          <span>${formatCurrency(saleData.tax)}</span>
        </div>
        <div class="total-row grand-total">
          <span>TOTAL</span>
          <span>${formatCurrency(saleData.total)}</span>
        </div>
      </div>
      
      <div class="receipt-divider"></div>
      
      <div class="receipt-payment">
        <div class="total-row">
          <span>Payment Method</span>
          <span>${saleData.payment_method.toUpperCase()}</span>
        </div>
        <div class="total-row">
          <span>Cash Received</span>
          <span>${formatCurrency(saleData.amount_paid)}</span>
        </div>
        <div class="total-row change">
          <span>Change</span>
          <span>${formatCurrency(saleData.change)}</span>
        </div>
      </div>
      
      <div class="receipt-footer">
        <div class="thank-you">Thank you for shopping!</div>
        <div class="come-again">Please come again</div>
      </div>
    </div>
  `;
  
  preview.innerHTML = receiptHtml;
  modal.classList.add('active');
}

// Close receipt modal
function closeReceiptModal() {
  const modal = document.getElementById('receiptModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

// Print receipt
function printReceipt() {
  const receiptContent = document.getElementById('receiptPreview').innerHTML;
  const printWindow = window.open('', '_blank', 'width=400,height=600');
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt - ${STORE_NAME}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Courier New', monospace; 
          padding: 10px;
          width: 280px;
          margin: 0 auto;
        }
        .pos-receipt { font-size: 12px; }
        .receipt-header { text-align: center; margin-bottom: 10px; }
        .store-logo { font-size: 32px; }
        .store-name { font-size: 16px; font-weight: bold; }
        .store-address, .store-phone { font-size: 10px; color: #666; }
        .receipt-info { margin: 10px 0; font-size: 10px; }
        .receipt-divider { border-top: 1px dashed #ccc; margin: 10px 0; }
        .receipt-item { margin: 5px 0; }
        .item-name { font-weight: bold; }
        .item-details { display: flex; justify-content: space-between; font-size: 11px; }
        .receipt-totals, .receipt-payment { margin-top: 10px; }
        .total-row { display: flex; justify-content: space-between; margin: 3px 0; }
        .grand-total { font-size: 14px; font-weight: bold; border-top: 1px solid #000; padding-top: 5px; }
        .change { font-weight: bold; color: #10B981; }
        .receipt-footer { text-align: center; margin-top: 20px; font-size: 11px; }
        .thank-you { font-weight: bold; }
        @media print {
          body { width: 280px; margin: 0; }
        }
      </style>
    </head>
    <body>
      ${receiptContent}
      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() {
            window.close();
          };
        };
      <\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

// Start new sale
function startNewSale() {
  closeReceiptModal();
  // Cart is already cleared after payment
  showAlert('Ready for next customer!', 'success');
  
  // Focus barcode input for quick scanning
  const barcodeInput = document.getElementById('barcodeInput');
  if (barcodeInput) {
    barcodeInput.focus();
  }
}

// Download receipt as PDF
function downloadReceiptAsPDF() {
  const receiptContent = document.getElementById('receiptPreview').innerHTML;
  const saleData = currentSaleData;
  
  // Create a new window with print-friendly content for PDF
  const printWindow = window.open('', '_blank', 'width=400,height=600');
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt - ${saleData.receipt_id || saleData.sale_id}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Courier New', monospace; 
          padding: 15px;
          width: 280px;
          margin: 0 auto;
          font-size: 12px;
        }
        .pos-receipt { width: 100%; }
        .receipt-header { text-align: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px dashed #333; }
        .store-logo { font-size: 36px; }
        .store-name { font-size: 18px; font-weight: bold; margin: 5px 0; }
        .store-address, .store-phone { font-size: 10px; color: #666; }
        .receipt-info { margin: 10px 0; font-size: 10px; }
        .receipt-divider { border-top: 1px dashed #999; margin: 12px 0; }
        .receipt-item { margin: 6px 0; }
        .item-name { font-weight: bold; font-size: 11px; }
        .item-details { display: flex; justify-content: space-between; font-size: 10px; margin-top: 2px; }
        .receipt-totals, .receipt-payment { margin-top: 12px; }
        .total-row { display: flex; justify-content: space-between; margin: 4px 0; }
        .grand-total { font-size: 14px; font-weight: bold; border-top: 2px solid #333; padding-top: 8px; margin-top: 8px; }
        .change { font-weight: bold; color: #10B981; }
        .discount { color: #e74c3c; }
        .receipt-footer { text-align: center; margin-top: 20px; padding-top: 10px; border-top: 1px dashed #333; }
        .thank-you { font-weight: bold; font-size: 12px; }
        .come-again { font-size: 10px; color: #666; margin-top: 5px; }
        @media print {
          body { width: 280px; margin: 0; }
          @page { size: 80mm; margin: 0; }
        }
      </style>
    </head>
    <body>
      ${receiptContent}
    </body>
    </html>
  `);
  printWindow.document.close();
  
  // Trigger print dialog for PDF save
  printWindow.onload = function() {
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
}

// Print last receipt - called by PRINT RECEIPT button
async function printLastReceipt() {
  // If there's a current sale data, show the modal with that data
  if (currentSaleData) {
    showReceiptModal(currentSaleData);
    return;
  }
  
  let lastSaleId = localStorage.getItem('lastSaleId');
  
  // If no stored ID, try to get from API
  if (!lastSaleId) {
    try {
      const response = await API.get('/sales/last');
      if (response.success && response.data) {
        lastSaleId = response.data.sale_id;
        localStorage.setItem('lastSaleId', lastSaleId);
      }
    } catch (error) {
      console.error('Error fetching last sale:', error);
    }
  }
  
  if (!lastSaleId) {
    showAlert('No previous sale found. Complete a sale first to print receipt.', 'warning');
    return;
  }
  
  // Open receipt in new tab
  window.open(`/receipt/${lastSaleId}`, '_blank');
}

// Setup event listeners
function setupEventListeners() {
  // Search input
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(filterProducts, 300));
  }
  
  // Also search on barcode input
  const barcodeInput = document.getElementById('barcodeInput');
  if (barcodeInput) {
    barcodeInput.addEventListener('input', debounce((e) => {
      const value = e.target.value.trim();
      if (value.length >= 2) {
        // If it looks like a search term, search products
        filterProducts();
      }
    }, 300));
    
    barcodeInput.addEventListener('keypress', async (e) => {
      if (e.key === 'Enter') {
        const barcode = barcodeInput.value.trim();
        if (barcode) {
          try {
            const response = await API.get(`/products/barcode/${barcode}`);
            if (response.success) {
              addToCart(response.data.product_id);
              barcodeInput.value = '';
            } else {
              showAlert('Product not found', 'error');
            }
          } catch (error) {
            showAlert('Product not found', 'error');
          }
        }
      }
    });
  }
  
  // Discount input
  const discountInput = document.getElementById('discountInput');
  if (discountInput) {
    discountInput.addEventListener('input', () => updateCartSummary());
  }
  
  // Payment method dropdown
  const paymentMethodSelect = document.getElementById('paymentMethod');
  if (paymentMethodSelect) {
    paymentMethodSelect.addEventListener('change', (e) => {
      selectedPaymentMethod = e.target.value;
      
      // Show/hide amount paid field based on payment method
      const amountPaidInput = document.getElementById('amountPaid');
      const quickCashDiv = document.querySelector('.quick-cash');
      
      if (selectedPaymentMethod === 'cash') {
        if (amountPaidInput) amountPaidInput.style.display = 'block';
        if (quickCashDiv) quickCashDiv.style.display = 'flex';
      } else {
        if (amountPaidInput) amountPaidInput.style.display = 'none';
        if (quickCashDiv) quickCashDiv.style.display = 'none';
      }
    });
  }
  
  // Quick cash buttons
  document.querySelectorAll('.quick-cash-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const { total } = updateCartSummary();
      const cash = parseFloat(btn.dataset.cash);
      document.getElementById('amountPaid').value = cash >= total ? cash : total;
    });
  });
  
  // Complete sale button (PAY NOW)
  const payBtn = document.getElementById('payBtn');
  if (payBtn) {
    payBtn.addEventListener('click', completeSale);
  }
  
  // Also support the old completeSaleBtn for backward compatibility
  const completeBtn = document.getElementById('completeSaleBtn');
  if (completeBtn) {
    completeBtn.addEventListener('click', completeSale);
  }
  
  // Print receipt button
  const printReceiptBtn = document.getElementById('printReceiptBtn');
  if (printReceiptBtn) {
    printReceiptBtn.addEventListener('click', printLastReceipt);
  }
  
  // Clear cart button
  const clearBtn = document.getElementById('clearCartBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        renderCart();
      }
    });
  }
}

// Make functions globally available
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.completeSale = completeSale;
window.printLastReceipt = printLastReceipt;
window.showReceiptModal = showReceiptModal;
window.closeReceiptModal = closeReceiptModal;
window.printReceipt = printReceipt;
window.startNewSale = startNewSale;
window.downloadReceiptAsPDF = downloadReceiptAsPDF;
window.processPaystackPayment = processPaystackPayment;
window.pollPaymentVerification = pollPaymentVerification;
window.updatePaymentMethodUI = updatePaymentMethodUI;
