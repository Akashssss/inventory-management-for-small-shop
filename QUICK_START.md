# 🚀 Quick Start Guide - Run Locally

This guide will help you start the entire inventory management system locally in 5 minutes.

---

## ✅ Prerequisites

- **Node.js** (v18+): [Download](https://nodejs.org)
- **MongoDB** (running locally): One of:
  - MongoDB Community Edition: [Download](https://www.mongodb.com/try/download/community)
  - MongoDB Atlas (cloud): [Sign up](https://www.mongodb.com/cloud/atlas)
  - Docker: `docker run -d -p 27017:27017 --name mongodb mongo:latest`

---

## 📋 Step 1: Setup Backend

### 1.1 Navigate to Backend Directory
```bash
cd inventory/backend
```

### 1.2 Install Dependencies
```bash
npm install
```

### 1.3 Create `.env` File
Create a file named `.env` in `inventory/backend/.env`:

```env
# MongoDB Connection
MONGODB_URI=mongodb://localhost:27017/inventory

# JWT Secret (use any random string - change in production!)
JWT_SECRET=your-secret-key-change-in-production

# Server Port
PORT=3000

# Environment
NODE_ENV=development
```

**MongoDB Connection Examples**:
- Local MongoDB: `mongodb://localhost:27017/inventory`
- MongoDB Atlas: `mongodb+srv://username:password@cluster.mongodb.net/inventory?retryWrites=true&w=majority`
- Docker: `mongodb://mongodb:27017/inventory`

### 1.4 Build TypeScript
```bash
npm run build
```

**Expected Output**: Should complete silently with zero errors

### 1.5 Start Backend Server
```bash
npm run dev
```

**Expected Output**:
```
Running on http://localhost:3000
MongoDB connected successfully
```

✅ **Backend is running!** Leave this terminal open.

---

## 📋 Step 2: Setup Frontend

Open a **NEW terminal window/tab** and proceed:

### 2.1 Navigate to Frontend Directory
```bash
cd my-app
```

### 2.2 Install Dependencies
```bash
npm install
```

### 2.3 Create `.env.local` File
Create a file named `my-app/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NODE_ENV=development
```

### 2.4 Start Frontend Dev Server
```bash
npm run dev
```

**Expected Output**:
```
▲ Next.js 16.1.6
- Local: http://localhost:3001
```

✅ **Frontend is running!**

---

## 🎯 Step 3: Test the System

### 3.1 Open Application
1. Open browser: **http://localhost:3001**
2. You'll see the **Login** page

### 3.2 Create a Test Account
1. Click **"Don't have an account? Sign up here"**
2. Enter:
   - **Email**: `seller@test.com`
   - **Password**: `Test123!`
   - **Name**: `Test Seller`
   - **Role**: Keep as **Seller** (or select Admin for full features)
3. Click **Sign Up**
4. Check browser console for success message

### 3.3 Test Key Features

Once logged in, you'll see the **Dashboard** with navigation:

#### 🛒 Billing (Seller)
- Click sidebar → **Billing**
- Select a category (or add Products first)
- Add items to cart
- Click **Checkout** to create order

#### 📦 Inventory (All Roles)
- Click sidebar → **Inventory**
- Click **+ Add Product** to create products
- Click product rows to edit/delete
- Products appear in Billing page automatically

#### 📋 Orders (All Roles)
- View all created orders
- Filter by status, payment method, date range
- Export orders to **Excel** or **PDF**

#### 🔧 Reconciliation (Admin only)
- Must login as **Admin** to see this
- View pending quick-add logs
- Adjust quantities for products
- Submit bulk reconciliation

#### 👥 Sellers (Admin only)
- Manage user accounts
- Add/Edit/Delete users
- Assign roles (Admin/Seller)

#### ⚙️ Settings (All Roles)
- Edit profile (name)
- Change password
- View account info

---

## 🛠️ Troubleshooting

### "Connection refused" on Backend Startup
**Problem**: MongoDB is not running
**Solution**:
1. Ensure MongoDB is running:
   - Local: `mongod` command in another terminal
   - Docker: `docker start mongodb`
   - Atlas: Check connection string in `.env`
2. Verify `MONGODB_URI` in `.env` is correct

### "Cannot GET /api/..." in Frontend
**Problem**: Backend server not running
**Solution**:
1. Verify backend terminal shows `Running on http://localhost:3000`
2. Check backend `.env` has correct `PORT=3000`
3. Check CORS isn't blocking (should see `Access-Control-Allow-Origin` headers)

### "Module not found" Errors
**Problem**: Dependencies not installed
**Solution**:
```bash
# Backend
cd inventory/backend
rm -rf node_modules package-lock.json
npm install
npm run build

# Frontend
cd my-app
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### "Tenant ID is required" Error (NOW FIXED ✅)
**Status**: Fixed in v1.1 - Backend now uses `default-tenant` for local development
- If you still see this: ensure you've rebuilt backend (`npm run build`)

### Port Already in Use
**Problem**: Port 3000 or 3001 is occupied
**Solution**:
```bash
# Find and kill process on port 3000
# Linux/Mac:
lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9
lsof -i :3001 | grep LISTEN | awk '{print $2}' | xargs kill -9

# Windows (PowerShell):
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process
Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess | Stop-Process
```

Or change ports in `.env` and `next.config.ts`

---

## 📱 System Architecture

```
┌─────────────────┐
│   Browser       │
│ localhost:3001  │
└────────┬────────┘
         │ HTTP
         ▼
┌─────────────────────────────┐
│   Next.js Frontend          │
│ ├─ Login Page               │
│ ├─ Dashboard (Analytics)    │
│ ├─ Billing/POS              │
│ ├─ Inventory Management     │
│ ├─ Orders & Export (XLS/PDF)│
│ ├─ Reconciliation (Admin)   │
│ ├─ Sellers (Admin)          │
│ └─ Settings                 │
└────────┬────────────────────┘
         │ /api proxy
         ▼
┌──────────────────────────────┐
│   Express.js Backend         │
│ ├─ Authentication            │
│ ├─ Product Management        │
│ ├─ Order Processing          │
│ ├─ Stock Transactions        │
│ ├─ Quick-Add with Logs       │
│ └─ Reconciliation            │
└─────────┬────────────────────┘
          │
          ▼
     ┌──────────┐
     │ MongoDB  │
     │ Database │
     └──────────┘
```

---

## 🎨 UI Features

### Pages & Features

| Page | Role | Features |
|------|------|----------|
| **Login** | All | Email/password, sign up, role selection |
| **Dashboard** | All | Sales stats, profit, low stock alerts, charts |
| **Billing** | Seller+ | Quick-add items, category selector, shopping cart, checkout |
| **Inventory** | All | Product CRUD, search, filter by category, profit margin |
| **Orders** | All | Advanced filtering, sorting, pagination, XLS/PDF export |
| **Reconciliation** | Admin | View pending logs, adjust quantities, batch submit |
| **Sellers** | Admin | Create/edit/delete users, assign roles |
| **Settings** | All | Edit profile, change password, account info |

### Data-Table Features
- **Sorting**: Click column headers
- **Filtering**: Search box + filter dropdowns
- **Pagination**: 10 items per page with next/prev controls
- **Export**: Download as Excel or PDF (Orders page)

---

## 🔐 Security Notes

### Local Development
- JWT Secret in `.env` is for development only
- TenantID middleware auto-uses `default-tenant` (single-tenant mode)
- Passwords stored with bcrypt hashing
- Tokens stored in browser localStorage

### Production (Future)
- Generate secure JWT secret (256-bit random)
- Enable actual multi-tenancy with tenant IDs
- Use environment-specific secrets manager
- Setup HTTPS/SSL certificates
- Implement rate limiting
- Enable request logging & monitoring

---

## 📊 Sample Data

After starting the system, you can:

1. **Create a seller account** (login → sign up)
2. **Add products** (Inventory → + Add Product)
   - SKU: `PROD001`
   - Name: `Coffee Cup`
   - Category: `Beverages`
   - Price: `₹50`
   - Cost: `₹25`
   - Stock: `100`
3. **Create orders** (Billing → add items → checkout)
4. **View analytics** (Dashboard → charts update automatically)
5. **Export data** (Orders → Download XLS/PDF)

---

## 🆘 Getting Help

### Check Logs
```bash
# Backend logs (in backend terminal)
# Should see: "Running on http://localhost:3000"

# Frontend logs (in frontend terminal)  
# Should see: "▲ Next.js 16.1.6 - Local: http://localhost:3001"

# Browser console (F12)
# Check for API errors in Network tab
```

### Common Issues Checklist

- [ ] MongoDB running? (`mongod` or Docker container)
- [ ] Backend built? (`npm run build` in backend dir)
- [ ] Backend started? (`npm run dev` on port 3000)
- [ ] Frontend started? (`npm run dev` on port 3001)
- [ ] `.env` files created with correct values?
- [ ] Ports 3000 & 3001 not in use?
- [ ] Browser cache cleared? (Ctrl+Shift+Del)

---

## 📚 Next Steps

After confirming everything works:

1. **Explore the codebase**: Check pages in `my-app/app/`
2. **Customize**: Edit colors, add company logo, change theme
3. **Deploy**: When ready, see deployment guides (Vercel, Heroku, etc.)
4. **Database**: Backup MongoDB regularly, setup automated backups
5. **Monitoring**: Setup error tracking (Sentry, LogRocket)

---

## ✅ Verification Checklist

Run through this to ensure complete setup:

- [ ] Backend starts: `npm run dev` shows `Running on http://localhost:3000`
- [ ] Frontend starts: `npm run dev` shows `http://localhost:3001`
- [ ] Browser: Open `http://localhost:3001` → See login page
- [ ] Sign up: Create seller account with email/password
- [ ] Dashboard: Loads with stat cards (may show 0 initially)
- [ ] Inventory: Can add a product
- [ ] Billing: Product appears in category selector
- [ ] Orders: Can view empty list
- [ ] Settings: Can view profile section

**All checks pass?** 🎉 You're ready to use the system!

---

**Version**: 1.1  
**Last Updated**: January 2025  
**Status**: ✅ Ready for Local Development
