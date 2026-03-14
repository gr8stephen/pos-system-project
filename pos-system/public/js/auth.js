// WebPOS - Authentication JavaScript

document.addEventListener('DOMContentLoaded', async () => {
  // Check if already logged in
  const isLoginPage = window.location.pathname === '/login';
  
  if (!isLoginPage) {
    await checkAuth();
    loadUserInfo();
  } else {
    // Setup login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }
  }
});

// Handle Login
async function handleLogin(e) {
  e.preventDefault();
  
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const errorDiv = document.getElementById('loginError');
  const submitBtn = document.getElementById('loginSubmit');
  
  // Clear previous errors
  if (errorDiv) {
    errorDiv.classList.add('hidden');
    errorDiv.textContent = '';
  }
  
  // Validate
  if (!username || !password) {
    showError('Please enter username and password');
    return;
  }
  
  // Disable button
  submitBtn.disabled = true;
  submitBtn.textContent = 'Logging in...';
  
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Store user info
      localStorage.setItem('userId', data.data.userId);
      localStorage.setItem('userRole', data.data.role);
      localStorage.setItem('userName', data.data.fullName);
      
      // Redirect to dashboard
      window.location.href = '/dashboard';
    } else {
      showError(data.message || 'Login failed');
    }
  } catch (error) {
    showError('Connection error. Please try again.');
    console.error('Login error:', error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Login';
  }
}

// Show error
function showError(message) {
  const errorDiv = document.getElementById('loginError');
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
  }
}

// Load user info
async function loadUserInfo() {
  try {
    const user = await getCurrentUser();
    
    if (user) {
      const userNameEl = document.getElementById('userName');
      const userRoleEl = document.getElementById('userRole');
      const userInitialsEl = document.getElementById('userInitials');
      
      if (userNameEl) userNameEl.textContent = user.fullName;
      if (userRoleEl) userRoleEl.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
      if (userInitialsEl) {
        const initials = user.fullName.split(' ').map(n => n[0]).join('').toUpperCase();
        userInitialsEl.textContent = initials;
      }
    }
  } catch (error) {
    console.error('Error loading user info:', error);
  }
}

// Logout handler
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });
}

// Export
window.handleLogin = handleLogin;
