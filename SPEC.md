# Point of Sale (POS) System - Technical Specification

## 1. Project Overview

**Project Name:** WebPOS - Student POS System  
**Project Type:** Full-stack Web Application  
**Core Functionality:** A complete Point of Sale system for managing sales, products, inventory, customers, and generating reports.  
**Target Users:** Students learning POS development, small retail businesses

---

## 2. Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript (Vanilla) |
| Backend | Node.js + Express.js |
| Database | MySQL |
| Architecture | Three-tier (Presentation → Application → Data) |

---

## 3. System Architecture

```mermaid
graph TB
    subgraph Presentation Layer
        A1[Cashier Screen]
        A2[Admin Dashboard]
        A3[Product Search]
        A4[Checkout Page]
    end
    
    subgraph Application Layer
        B1[Auth Service]
        B2[Product Service]
        B3[Sales Service]
        B4[Payment Service]
        B5[Inventory Service]
        B6[Customer Service]
        B7[Report Service]
    end
    
    subgraph Data Layer
        C1[Users Table]
        C2[Products Table]
        C3[Customers Table]
        C4[Sales Table]
        C5[Sales_Items Table]
        C6[Inventory Table]
        C7[Payments Table]
    end
    
    A1 --> B1
    A2 --> B2
    A3 --> B3
    A4 --> B4
    B1 --> C1
    B2 --> C2
    B3 --> C4
    B4 --> C7
    B5 --> C6
    B6 --> C3
    B7 --> C4
```

---

## 4. Database Schema

### 4.1 Users Table
| Column | Type | Constraints |
|--------|------|-------------|
| user_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| username | VARCHAR(50) | UNIQUE, NOT NULL |
| password_hash | VARCHAR(255) | NOT NULL |
| full_name | VARCHAR(100) | NOT NULL |
| role | ENUM('admin','manager','cashier') | NOT NULL |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| last_login | TIMESTAMP | NULL |

### 4.2 Products Table
| Column | Type | Constraints |
|--------|------|-------------|
| product_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| product_name | VARCHAR(100) | NOT NULL |
| category | VARCHAR(50) | NOT NULL |
| price | DECIMAL(10,2) | NOT NULL |
| quantity | INT | DEFAULT 0 |
| barcode | VARCHAR(50) | UNIQUE |
| supplier | VARCHAR(100) | |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP |

### 4.3 Customers Table
| Column | Type | Constraints |
|--------|------|-------------|
| customer_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| customer_name | VARCHAR(100) | NOT NULL |
| phone | VARCHAR(20) | |
| email | VARCHAR(100) | |
| address | TEXT | |
| loyalty_points | INT | DEFAULT 0 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

### 4.4 Sales Table
| Column | Type | Constraints |
|--------|------|-------------|
| sale_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| sale_date | DATETIME | NOT NULL |
| user_id | INT | FOREIGN KEY → Users |
| customer_id | INT | FOREIGN KEY → Customers (nullable) |
| total_amount | DECIMAL(10,2) | NOT NULL |
| discount_amount | DECIMAL(10,2) | DEFAULT 0 |
| tax_amount | DECIMAL(10,2) | DEFAULT 0 |
| payment_method | ENUM('cash','card','mobile_money') | NOT NULL |
| status | ENUM('completed','refunded','voided') | DEFAULT 'completed' |

### 4.5 Sales_Items Table
| Column | Type | Constraints |
|--------|------|-------------|
| sale_item_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| sale_id | INT | FOREIGN KEY → Sales |
| product_id | INT | FOREIGN KEY → Products |
| quantity | INT | NOT NULL |
| unit_price | DECIMAL(10,2) | NOT NULL |
| subtotal | DECIMAL(10,2) | NOT NULL |

### 4.6 Inventory Table
| Column | Type | Constraints |
|--------|------|-------------|
| inventory_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| product_id | INT | FOREIGN KEY → Products |
| operation_type | ENUM('add','remove','adjust') | NOT NULL |
| quantity_change | INT | NOT NULL |
| reason | VARCHAR(255) | |
| user_id | INT | FOREIGN KEY → Users |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

### 4.7 Payments Table
| Column | Type | Constraints |
|--------|------|-------------|
| payment_id | INT | PRIMARY KEY, AUTO_INCREMENT |
| sale_id | INT | FOREIGN KEY → Sales |
| payment_method | ENUM('cash','card','mobile_money') | NOT NULL |
| amount_paid | DECIMAL(10,2) | NOT NULL |
| change_given | DECIMAL(10,2) | DEFAULT 0 |
| transaction_ref | VARCHAR(100) | |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

---

## 5. Module Specifications

### Module 1: Authentication System
- **Login**: Username/password authentication with session management
- **Logout**: Clear session and redirect to login
- **Password Security**: bcrypt hashing with salt
- **Role-based Access**: Admin, Manager, Cashier with different permissions
- **Session Timeout**: 30 minutes inactivity

### Module 2: Product Management
- **Add Product**: Form with name, category, price, quantity, barcode, supplier
- **Update Product**: Edit existing product details
- **Delete Product**: Soft delete (mark as inactive)
- **Search Product**: By name, barcode, or category
- **View Products**: Paginated list with filters

### Module 3: Inventory Management
- **Stock Update**: Automatic deduction after sale
- **Low Stock Alert**: Threshold-based notifications (configurable)
- **Stock Adjustment**: Manual add/remove with reason
- **Supplier Restocking**: Track replenishment orders

### Module 4: Sales Processing
- **Barcode Scan**: Input product via barcode scanner/keyboard
- **Cart Management**: Add, remove, update quantity
- **Calculate Total**: Subtotal + tax - discount
- **Apply Discount**: Percentage or fixed amount
- **Complete Sale**: Save transaction and update inventory

### Module 5: Payment Processing
- **Cash Payment**: Calculate change, record payment
- **Card Payment**: Record card transaction reference
- **Mobile Money**: Record mobile money transaction ID
- **Split Payment**: Multiple payment methods support

### Module 6: Customer Management
- **Register Customer**: Add new customer with details
- **Purchase History**: View customer's past transactions
- **Loyalty Points**: Award points on purchase, redeem for discount

### Module 7: Receipt Generation
- **Store Header**: Store name and address
- **Transaction Details**: Date, time, transaction ID
- **Item List**: Product name, qty, price, subtotal
- **Totals**: Subtotal, tax, discount, grand total
- **Payment Info**: Payment method and amount paid

### Module 8: Reporting & Analytics
- **Daily Sales Report**: Sales summary for today
- **Weekly Sales Report**: 7-day sales trend
- **Product Performance**: Best/worst selling products
- **Inventory Report**: Current stock levels
- **Cashier Report**: Sales by user

---

## 6. API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | User login |
| POST | /api/auth/logout | User logout |
| GET | /api/auth/me | Get current user |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/products | List all products |
| GET | /api/products/:id | Get product by ID |
| GET | /api/products/barcode/:barcode | Get product by barcode |
| POST | /api/products | Add new product |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product |
| GET | /api/products/categories | List categories |

### Sales
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/sales | Create new sale |
| GET | /api/sales | List sales (with filters) |
| GET | /api/sales/:id | Get sale details |
| POST | /api/sales/:id/refund | Refund sale |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/customers | List customers |
| GET | /api/customers/:id | Get customer by ID |
| POST | /api/customers | Add customer |
| PUT | /api/customers/:id | Update customer |
| GET | /api/customers/:id/history | Purchase history |

### Inventory
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/inventory | List inventory changes |
| POST | /api/inventory/adjust | Adjust stock |
| GET | /api/inventory/low-stock | Get low stock items |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/reports/daily | Daily sales report |
| GET | /api/reports/weekly | Weekly sales report |
| GET | /api/reports/products | Product performance |
| GET | /api/reports/inventory | Inventory status |

---

## 7. UI/UX Design Specification

### Color Palette
| Role | Color | Hex |
|------|-------|-----|
| Primary | Blue | #2563EB |
| Primary Dark | Dark Blue | #1D4ED8 |
| Primary Light | Light Blue | #DBEAFE |
| Secondary | Slate | #64748B |
| Accent | Emerald | #10B981 |
| Danger | Red | #EF4444 |
| Warning | Amber | #F59E0B |
| Background | White | #FFFFFF |
| Surface | Gray 50 | #F8FAFC |
| Border | Gray 200 | #E2E8F0 |
| Text Primary | Gray 900 | #0F172A |
| Text Secondary | Gray 600 | #475569 |

### Typography
- **Font Family**: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif
- **Headings**: 
  - H1: 28px, Bold (700)
  - H2: 24px, Semi-bold (600)
  - H3: 20px, Semi-bold (600)
- **Body**: 14px, Regular (400)
- **Small**: 12px, Regular (400)

### Layout Structure

#### Login Page
- Centered card with logo
- Username and password fields
- Remember me checkbox
- Login button

#### Main Dashboard (Admin)
- Left sidebar navigation (240px width)
- Top header with user info and logout
- Main content area with cards
- Quick action buttons

#### Cashier Screen
- Two-column layout:
  - Left (60%): Product grid/search
  - Right (40%): Cart and checkout
- Floating action buttons for common actions

#### Responsive Breakpoints
- Desktop: >= 1024px
- Tablet: 768px - 1023px
- Mobile: < 768px

---

## 8. Security Features

1. **Password Hashing**: bcrypt with 10 salt rounds
2. **Session Management**: express-session with secure cookies
3. **Input Validation**: Server-side validation on all inputs
4. **SQL Injection Prevention**: Prepared statements
5. **CORS Configuration**: Restrict to trusted origins
6. **Role-based Access Control**: Middleware for route protection

---

## 9. Project Directory Structure

```
pos-system/
├── config/
│   └── database.js
├── middleware/
│   ├── auth.js
│   └── roleCheck.js
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── sales.js
│   ├── customers.js
│   ├── inventory.js
│   └── reports.js
├── controllers/
│   ├── authController.js
│   ├── productController.js
│   ├── salesController.js
│   ├── customerController.js
│   ├── inventoryController.js
│   └── reportController.js
├── models/
│   ├── User.js
│   ├── Product.js
│   ├── Customer.js
│   ├── Sale.js
│   └── Inventory.js
├── public/
│   ├── css/
│   │   ├── style.css
│   │   ├── dashboard.css
│   │   └── cashier.css
│   ├── js/
│   │   ├── main.js
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   ├── cashier.js
│   │   └── products.js
│   └── images/
├── views/
│   ├── login.html
│   ├── dashboard.html
│   ├── cashier.html
│   ├── products.html
│   ├── customers.html
│   ├── inventory.html
│   ├── reports.html
│   └── receipt.html
├── server.js
├── package.json
└── README.md
```

---

## 10. Acceptance Criteria

1. ✅ Users can log in with valid credentials
2. ✅ Role-based access restricts unauthorized actions
3. ✅ Products can be added, edited, deleted, and searched
4. ✅ Barcode scanning works for adding products to cart
5. ✅ Sales are processed with proper inventory deduction
6. ✅ Multiple payment methods are supported
7. ✅ Receipts are generated for completed sales
8. ✅ Customer loyalty points are tracked
9. ✅ Low stock alerts are displayed
10. ✅ Reports show accurate sales and inventory data
11. ✅ Database can be backed up and restored
12. ✅ UI is responsive and works on different screen sizes

---

## 11. Installation & Setup

1. Install Node.js and MySQL
2. Create database: `CREATE DATABASE pos_system;`
3. Run: `npm install`
4. Configure database connection in `config/database.js`
5. Run: `node server.js`
6. Access: http://localhost:3000
