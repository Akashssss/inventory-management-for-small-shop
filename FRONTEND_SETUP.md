# Complete Inventory Management Frontend - Setup Guide

## Overview

This is a complete **Next.js 16.1.6** frontend for the Inventory Management System with the following features:

✅ **Authentication** - JWT-based login/register with localStorage persistence
✅ **Dashboard** - Analytics with stat cards and charts (sales trend, category breakdown)
✅ **Billing/POS** - Quick-add interface with category selector and shopping cart
✅ **Inventory** - Product management with CRUD operations, search, and filtering
✅ **Orders/History** - Data table with advanced filtering, sorting, pagination, and export (XLS/PDF)
✅ **Reconciliation** - Admin-only page for adjusting quick-add logs with products
✅ **Sellers Management** - Admin-only user management with role assignment
✅ **Settings** - Profile management and password change

## Tech Stack

- **Framework**: Next.js 16.1.6 (App Router)
- **Language**: TypeScript
- **UI Library**: shadcn/ui (Radix UI + Tailwind CSS)
- **State Management**: React Context (Auth)
- **HTTP Client**: Native fetch with api-client wrapper
- **Charts**: Recharts
- **Toasts**: Sonner
- **Export**: XLSX (Excel), jsPDF (PDF)
- **Forms**: React Hook Form + Zod (integration-ready)
- **URL State**: nuqs

## Project Structure

```
my-app/
├── app/
│   ├── page.tsx                          # Root page (redirects to login or dashboard)
│   ├── layout.tsx                        # Root layout with AuthProvider & Sonner
│   ├── login/
│   │   └── page.tsx                      # Login/Register page
│   └── (dashboard)/
│       ├── layout.tsx                    # Dashboard layout with sidebar navigation
│       ├── dashboard/
│       │   └── page.tsx                  # Dashboard (analytics, stat cards, charts)
│       ├── billing/
│       │   └── page.tsx                  # Billing/POS with quick-add & cart
│       ├── inventory/
│       │   └── page.tsx                  # Product management (CRUD, search, filter)
│       ├── orders/
│       │   └── page.tsx                  # Orders/History with data-table & export
│       ├── reconciliation/
│       │   └── page.tsx                  # Admin: reconcile quick-add logs
│       ├── sellers/
│       │   └── page.tsx                  # Admin: manage users and roles
│       └── settings/
│           └── page.tsx                  # Profile & password settings
├── lib/
│   ├── auth-context.tsx                  # React Context for auth state & JWT
│   ├── protected-route.tsx                # Route wrappers (ProtectedRoute, AdminRoute)
│   ├── api-client.ts                     # Centralized API client with environment config
│   └── utils.ts                          # Utility functions
├── next.config.ts                        # Dev proxy config for /api -> backend
└── package.json
```

## Installation & Setup

### 1. Prerequisites

- **Node.js** 18+ (check with `node --version`)
- **npm** or **yarn**
- **Backend running** on `http://localhost:3000` (see backend SETUP_AND_RUN.md)

### 2. Install Dependencies

```bash
cd my-app
npm install
```

### 3. Configure Environment (Optional)

Create `.env.local` in the `my-app` directory for custom API URL:

```bash
# Default behavior: uses relative /api (proxied by Next.js dev server)
# Optional: override with absolute URL (useful for production)
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

If this variable is not set, the frontend defaults to `/api` which is proxied to `http://localhost:3000/api` during development via `next.config.ts` rewrites.

### 4. Start Development Server

```bash
npm run dev
```

Server runs on **http://localhost:3001** (or next available port)

### 5. Open in Browser

Navigate to http://localhost:3001

You should see the login page. Use the default credentials (or register a new account):

```
Email: demo@shop.com
Password: demo123
Role: seller (or admin for full access)
```

## Key Features & Usage

### Login/Register

- **Sign In**: Existing users enter email + password
- **Sign Up**: New users enter email, password, name, and select role (seller/admin)
- **Token Storage**: JWT token stored in localStorage automatically; auto-login on page refresh
- **Protected Routes**: Non-authenticated users redirected to `/login`

### Dashboard

- **Stat Cards**: Total Sales, Total Profit, Low Stock Items, Pending Adjustments
- **Charts**:
  - Line chart: Sales trend (last 7 days)
  - Pie chart: Category breakdown
- **Low Stock Alert**: Count of products with stock < 10 units
- **Skeleton Loaders**: UI remains responsive during data fetch

### Billing/POS

- **Category Selector**: Dropdown to filter products by category
- **Price Tags**: Quick-add buttons for common price points (₹1–₹200)
- **Products List**: All products in selected category with "Add to Cart" buttons
- **Shopping Cart** (right panel):
  - View added items with quantity controls
  - Adjust quantities or remove items
  - Real-time subtotal, tax (5%), and total calculation
  - Checkout button creates order and decrements stock
- **Quick-Add Logging**: Special small product billing with category/price tracking

### Inventory Management

- **Search & Filter**: By product name, SKU, or category
- **Product Table**: Displays SKU, Name, Category, Price, Cost, Profit, Stock
- **Stock Indicators**: Color-coded badges (red=out, orange=low, green=ok)
- **CRUD Operations**:
  - **Add**: Dialog form for new product
  - **Edit**: Dialog form with pre-filled data
  - **Delete**: Soft delete with confirmation
- **Profit Calculation**: Automatically shows profit per unit (Price - Cost)

### Orders/History

- **Data Table**: Paginated list of all orders (10 per page)
- **Filters & Search**:
  - Order ID or seller name search
  - Status (completed, pending, cancelled)
  - Payment method (cash, card, UPI)
  - Date range picker (from/to)
- **Sorting**: Click column headers (extensible with TanStack React Table)
- **Export**:
  - **XLS Export**: Downloads order list as Excel spreadsheet
  - **PDF Export**: Generates PDF report with order details
- **Order Details**: Click "View" button to see full order in modal (items, totals, payment method)
- **Pagination**: Previous/Next buttons with page counter

### Reconciliation (Admin Only)

- **Quick-Add Logs List**: Shows unresolved logs with category, price tag, quantity
- **Adjustment Interface**: 
  - Select a log to reconcile
  - View products in that category
  - Adjust quantities up/down for each product
  - Summary of adjustments before submit
- **Submit**: Applies stock changes and marks log as resolved
- **Role Check**: Non-admin users cannot access this page

### Sellers Management (Admin Only)

- **User List**: All users with email, name, role, status, creation date
- **Add Seller**: Dialog form to create new user (email, password, name, role)
- **Edit Seller**: Update name, role, disable/enable account (password optional)
- **Delete Seller**: Permanently remove user account
- **Status Toggle**: Disable/enable user without deletion
- **Role Assignment**: Assign seller or admin role to users

### Settings

- **Profile Card**: View and edit name (email is read-only)
- **Security Card**: Change password with current password validation
- **Account Info**: User ID, account type, status
- **Logout Button**: Clear token and return to login

## API Integration

All API calls use the centralized `lib/api-client.ts` helper:

```typescript
import { api } from '@/lib/api-client';

// Auth
await api.auth.login(email, password);
await api.auth.register(email, password, name, role);

// Products
await api.products.list();
await api.products.byCategory(category);
await api.products.create(data);
await api.products.update(id, data);
await api.products.delete(id);

// Orders
await api.orders.list();
await api.orders.create(items, paymentMethod);

// Quick-Add
await api.quickAdd.add(category, priceTag, quantity);
await api.quickAdd.getLogs();
await api.quickAdd.reconcile(logId, adjustments);

// Users
await api.users.list();
await api.users.update(id, data);
await api.users.delete(id);
await api.users.updateProfile(data);
await api.users.changePassword(currentPassword, newPassword);
```

## Authentication Flow

1. **User logs in** → Backend returns JWT token + user object
2. **Token stored** in localStorage under key `"auth"`
3. **Auth Context** automatically restores token on page load
4. **Protected Routes** check if user exists; if not, redirect to `/login`
5. **API calls** include token via Auth header (handled by backend if needed)
6. **Logout** clears localStorage and redirects to `/login`

## Development Proxy Explanation

The **dev server proxy** (configured in `next.config.ts`) allows frontend requests to `/api/*` to be forwarded to the backend:

```
Frontend Request:  GET /api/products
↓ (Next.js rewrites)
Backend Request:   GET http://localhost:3000/api/products
↓
Backend Response
↓ (returned to frontend)
Frontend receives: Product list
```

This eliminates CORS issues during development and allows using relative URLs in the frontend.

## Production Build

```bash
npm run build
npm start
```

For production, update `.env.local` to use absolute backend URL:

```
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
```

## Troubleshooting

### Page shows "Loading..." endlessly
- **Cause**: Backend not running or CORS issues
- **Fix**: Ensure backend is running on `http://localhost:3000` and `/health` endpoint returns `{status: "ok"}`

### Login fails with "Network error"
- **Cause**: Backend not responding or invalid credentials
- **Fix**: Check backend logs, verify credentials are correct

### Products don't load in Billing page
- **Cause**: No products exist in database or category filter is empty
- **Fix**: Add products via Inventory page first, then select category

### Export buttons don't work
- **Cause**: xlsx or jsPDF not installed
- **Fix**: Verify dependencies with `npm ls xlsx jspdf`

### Admin pages show "Not authenticated"
- **Cause**: Current user is not Admin role
- **Fix**: Login with an admin account or ask admin to change your role in Users Management

## Performance Tips

- **Images**: Use Next.js `<Image>` component for optimization
- **Data Fetching**: SWR/React Query could be added for caching (currently uses plain fetch)
- **Code Splitting**: Next.js bundles pages separately; use dynamic imports for heavy components
- **Database Indexing**: Backend should index frequently filtered fields (category, sellerId, createdAt)

## Future Enhancements

- [ ] Real-time notifications (WebSocket for low-stock alerts)
- [ ] Image upload for products
- [ ] Bulk operations (import/export products)
- [ ] Advanced reporting and analytics
- [ ] Multi-tenant support
- [ ] Mobile app (React Native)
- [ ] Offline mode with service workers
- [ ] Dark mode toggle
- [ ] Internationalization (i18n)

## Support & Contribution

For issues or improvements, refer to the backend documentation in `inventory/backend/SETUP_AND_RUN.md` for full context on the system architecture.
