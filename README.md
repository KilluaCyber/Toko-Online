# UrbanMart Store — Shop Smart, Live Better.

Modern full-stack American-style e-commerce storefront and admin dashboard built with **React, TypeScript, Tailwind CSS, Express.js, and MySQL (`mysql2`)**.

## Features

### Customer Storefront (`/`)
- Top announcement bar, sticky header with category dropdown, live search bar, wishlist, cart badge, and account menu
- Auto-sliding hero banner carousel with product photography
- Curated 8-category showcase, Flash Sale countdown section with stock progress, Featured Products, Best Sellers, New Arrivals, and Promotional Banner
- Full Product Catalog (`/products`, `/category/:slug`) with search, category/price/stock filters, sorting, and pagination
- Premium Product Detail (`/products/:slug`) with gallery, hover zoom, quantity caps, reviews, wishlist toggle, Buy Now, and related items
- Persistent Shopping Cart (`/cart` + slide-over feedback) using `localStorage` for guests and database sync for logged-in customers
- Complete Checkout (`/checkout`) with COD, Manual Bank Transfer, and Manual E-Wallet, coupon validation (`SMART10`, `URBAN75`), server-side total recalculation, atomic stock reduction, and order receipt confirmation
- Customer Authentication (`/login`, `/register`) and Account Portal (`/account`, `/account/orders`, `/account/profile`, `/wishlist`) with saved addresses and password updates

### Admin Dashboard (`/singdue` & `/singdue/login`)
- Role-protected workspace with collapsible responsive sidebar and breadcrumbs
- Real-time KPI overview, Recharts sales/revenue/category/status analytics (`today`, `7d`, `30d`, `year`), recent orders, and low-stock alerts
- Full CRUD for **Products** (with Multer image upload, preview, deletion, featured/flash sale flags, soft-archiving for ordered items)
- Full CRUD for **Categories** (safe deletion guard when products exist)
- **Orders** management (search, status/payment filters, courier & tracking number, printable invoice, idempotent stock restore on cancellation)
- **Customers** management (profiles, transaction history, total spend, account enable/disable)
- **Inventory** management (manual stock adjustment with movement logs)
- **Promotions & Coupons** management
- **Reports** (daily/monthly/yearly sales, product sales, inventory report, CSV export, print)
- **Store Settings** & Hero Banner management (updates apply live to storefront)

## MySQL Database Setup

1. Ensure MySQL 8.0+ or MariaDB 10.6+ is running locally on port `3306`.
2. Create and import the database schema (18 relational tables):
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p urbanmart_db < database/seed.sql
   ```
3. Copy `.env.example` to `.env` and configure your MySQL connection and secrets:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=urbanmart_db
   JWT_SECRET=generate_a_long_random_secret
   CLIENT_URL=http://localhost:3000
   ```
4. Replace the placeholder admin password hash in `database/seed.sql` (or use `ADMIN_INITIAL_PASSWORD` in `.env` on first run):
   ```bash
   node -e "console.log(require('bcryptjs').hashSync('YOUR_STRONG_PASSWORD', 12))"
   ```

## Running the App

```bash
npm install
npm run dev
```

- Storefront: `http://localhost:3000`
- Admin Dashboard: `http://localhost:3000/singdue`
- Admin Login / First-Run Setup: `http://localhost:3000/singdue/login`

## Production Build

```bash
npm run build
npm start
```

> **Environment Note**: When `DB_HOST` is unreachable (such as in a standalone preview container without a running MySQL server), the backend automatically activates a transactional server-side relational repository (`server/data/urbanmart_store.json`) with identical schema, API behavior, and seed data. Once MySQL is reachable with valid `.env` credentials, the server seamlessly connects to `urbanmart_db` via `mysql2/promise` with parameterized queries and InnoDB transactions.

## Security Practices
- Parameterized SQL queries throughout
- Passwords hashed with `bcryptjs` (cost 12)
- Role-based access control (`admin` vs `customer`) and strict order-ownership checks
- JWT authentication kept in client memory via `Authorization: Bearer` headers
- Server-side price, shipping, discount, and grand total recalculation during checkout
- Validated image uploads (type, extension, and size limits) stored with randomized filenames
- Helmet security headers, CORS restrictions, and API rate limiting
