// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  
  // If it's an API request, return JSON
  if (req.originalUrl.startsWith('/api')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }
  
  // Otherwise redirect to login
  return res.redirect('/login');
};

module.exports = requireAuth;
