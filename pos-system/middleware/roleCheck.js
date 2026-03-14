// Role-based access control middleware
const roleCheck = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    if (!req.session.userRole) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    const userRole = req.session.userRole;
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    
    if (roles.includes(userRole)) {
      return next();
    }
    
    // If it's an API request, return JSON
    if (req.originalUrl.startsWith('/api')) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action'
      });
    }
    
    // Otherwise show access denied page
    return res.status(403).send(`
      <html>
        <head>
          <title>Access Denied</title>
          <style>
            body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f5f5f5; }
            .container { text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #EF4444; }
            p { color: #64748B; }
            a { color: #2563EB; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Access Denied</h1>
            <p>You do not have permission to access this page.</p>
            <a href="/dashboard">Return to Dashboard</a>
          </div>
        </body>
      </html>
    `);
  };
};

module.exports = roleCheck;
