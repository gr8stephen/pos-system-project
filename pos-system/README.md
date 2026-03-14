# WebPOS - Point of Sale System

A complete, full-stack Point of Sale (POS) system built with web technologies. Perfect for student projects and small businesses.

## Features

- **User Authentication** - Secure login with role-based access (Admin, Manager, Cashier)
- **Product Management** - Add, edit, delete, and search products with barcode support
- **POS Screen** - Modern cashier interface with barcode scanning, cart management
- **Sales Processing** - Complete sales flow with discounts, tax calculation, payment methods
- **Inventory Management** - Real-time stock tracking, low stock alerts
- **Customer Management** - Customer database with loyalty points system
- **Receipt Generation** - Printable receipts for completed transactions
- **Reports & Analytics** - Daily/weekly sales, product performance, cashier reports

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js + Express.js
- **Database**: MySQL
- **Authentication**: Session-based with bcrypt password hashing

## Project Structure

```
pos-system/
├── config/
│   └── database.js       # MySQL connection
├── controllers/          # Business logic
├── database/
│   ├── schema.sql       # Database schema
│   └── init.js          # Initialization script
├── middleware/          # Auth & role middleware
├── models/              # Database models
├── public/
│   ├── css/             # Stylesheets
│   └── js/              # Frontend JavaScript
├── routes/              # API routes
├── views/               # HTML pages
├── server.js            # Entry point
├── package.json
└── .env.example
```

## Installation

### Prerequisites

- Node.js (v14+)
- MySQL (v5.7+)

### Steps

1. **Clone the repository**
   ```bash
   cd pos-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure database**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env with your database credentials
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=pos_system
   ```

4. **Initialize database**
   ```bash
   npm run init-db
   ```
   
   This creates all tables and adds:
   - Default admin user (username: `admin`, password: `admin123`)
   - Sample products across various categories

5. **Start the server**
   ```bash
   npm start
   ```

6. **Access the application**
   - Open http://localhost:3000
   - Login with: `admin` / `admin123`

## Default Login Credentials

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Administrator |

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - List products
- `GET /api/products/:id` - Get product
- `GET /api/products/barcode/:barcode` - Get by barcode
- `POST /api/products` - Add product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Sales
- `POST /api/sales` - Create sale
- `GET /api/sales` - List sales
- `GET /api/sales/today` - Today's sales
- `POST /api/sales/:id/refund` - Refund sale

### Customers
- `GET /api/customers` - List customers
- `POST /api/customers` - Add customer
- `PUT /api/customers/:id` - Update customer

### Inventory
- `GET /api/inventory` - Inventory history
- `GET /api/inventory/low-stock` - Low stock items
- `POST /api/inventory/adjust` - Adjust stock

### Reports (Admin/Manager only)
- `GET /api/reports/daily` - Daily sales report
- `GET /api/reports/weekly` - Weekly sales report
- `GET /api/reports/products` - Product performance
- `GET /api/reports/cashiers` - Cashier performance

## User Roles

| Role | Permissions |
|------|-------------|
| Admin | Full access to all features |
| Manager | Manage products, customers, inventory, view reports |
| Cashier | Process sales, view limited data |

## Screenshots

- **Login Page**: Clean, modern login interface
- **Dashboard**: Overview with stats and quick actions
- **POS Screen**: Two-panel layout for product selection and cart
- **Products**: Table view with search and pagination
- **Reports**: Interactive reports with date filtering

## Configuration

Edit `.env` file to customize:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=pos_system
PORT=3000
SESSION_SECRET=your_secret_key
TAX_RATE=0.1
LOW_STOCK_THRESHOLD=10
```

## Future Enhancements

- Barcode scanner hardware integration
- Receipt printer support
- Multi-branch support
- Data export/backup
- Advanced analytics
- Mobile app support

## License

MIT License - Feel free to use for learning or commercial purposes.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues or questions, please open an issue on the repository.
