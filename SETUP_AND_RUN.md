# Inventory Management System - Setup & Run Guide

## Project Structure

```
nextjsTable/
├── inventory/
│   ├── backend/          # Express + MongoDB backend with query engine
│   │   └── src/
│   │       ├── app.ts
│   │       ├── models/          (Product, User, Order, StockTransaction, QuickAddLog)
│   │       ├── controllers/     (Auth, Product, Order, QuickAdd)
│   │       ├── routes/
│   │       ├── middleware/      (Auth, Security)
│   │       ├── core/            (Query engine)
│   │       ├── repositories/
│   │       ├── exceptions/
│   │       └── lib/             (Auth utils)
│   └── frontend/         # Vite + React with shadcn/ui (legacy, reference only)
└── my-app/              # Next.js + shadcn/ui (primary frontend)
    ├── app/
    │   └── quick-add/page.tsx
    ├── components/
    │   ├── quick-add/QuickAddPanel.tsx
    │   └── ui/              (shadcn components)
    ├── lib/
    │   └── api-client.ts    (API helper functions)
    └── next.config.ts       (with /api rewrite proxy)
```

## Prerequisites

- Node.js 18+ and npm
- MongoDB (running locally or remote connection string)
- Environment variables configured

## Backend Setup

### 1. Install Dependencies

```bash
cd inventory/backend
npm install
```

### 2. Configure Environment

Create `.env` file:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/inventory
JWT_SECRET=your_secret_key_change_in_production
JWT_EXPIRES_IN=7d
MAX_QUERY_COMPLEXITY=100
```

### 3. Start Backend

```bash
cd inventory/backend
npm run dev
# or
node dist/index.js
```

Backend will run on `http://localhost:3000`

**Endpoints:**
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login (returns JWT token)
- `GET /api/products` — List products
- `POST /api/products` — Create product
- `GET /api/products/:id` — Get product
- `PUT /api/products/:id` — Update product
- `DELETE /api/products/:id` — Soft delete product
- `POST /api/products/:id/restore` — Restore product
- `GET /api/products/category/:category` — Filter by category
- `POST /api/orders` — Create order (billing)
- `GET /api/orders` — List orders
- `POST /api/quick/quick-add` — Quick add small product
- `POST /api/quick/reconcile` — Reconcile quick-add logs (admin only)

## Frontend Setup (Next.js)

### 1. Install Dependencies

```bash
cd my-app
npm install
```

### 2. Configure Environment (Optional)

Create `.env.local` (optional, defaults to relative `/api`):

```env
# .env.local defaults to /api (proxied via next.config.ts rewrite)
# Uncomment to override:
# NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 3. Start Frontend

```bash
cd my-app
npm run dev
```

Frontend will run on `http://localhost:3001` (or next available port).

**How the proxy works:**
- Requests to `/api/*` are rewritten to `http://localhost:3000/api/*` via `next.config.ts` rewrites.
- The Next.js dev server automatically proxies the request to the backend.
- Frontend code uses relative `/api/...` URLs via `lib/api-client.ts`.

### 4. Access Application

Open `http://localhost:3001`:

- **Quick Add Page:** `/quick-add`
  - Select category
  - Choose price tag (₹1–₹200)
  - Enter quantity
  - Quick Add (logs without stock change) or Quick Add & Resolve (logs + decrements stock)
  - View available products for selected category/price

## Frontend Setup (Vite - Legacy Reference)

If using the Vite frontend (`inventory/frontend`) instead of Next.js:

```bash
cd inventory/frontend
npm install
npm run dev
```

Vite will run on `http://localhost:5173` with `/api` proxied to `http://localhost:3000`.

## API Client Helper

All API calls go through `lib/api-client.ts`:

```typescript
import { api } from '@/lib/api-client';

// Login
const res = await api.auth.login('user@example.com', 'password');

// Create order
const res = await api.orders.create(
  [{ productId: '...', quantity: 2, unitPrice: 100 }],
  'cash'
);

// Quick add
const res = await api.quickAdd.add('Candies', 2, 5, true);

// Reconcile (admin only)
const res = await api.quickAdd.reconcile(logId, [
  { productId: '...', quantityChange: -2, reason: 'loss' }
]);
```

## Key Features Implemented

✅ **Backend:**
- Advanced query engine with 23 operators (filtering, sorting, pagination, search)
- JWT authentication (email/password local auth)
- RBAC (admin/seller roles)
- Models: Product, User, Order, StockTransaction, QuickAddLog
- Multi-tenancy support
- Soft delete support
- Stock transaction tracking

✅ **Frontend:**
- Quick Add UI with category selector, price tags (₹1–₹200), and quantity input
- Products data-table showing available items by category/price
- API client helper with environment-based configuration
- Dev proxy for seamless frontend-backend communication
- shadcn/ui components and Tailwind CSS styling

## Production Build

### Backend

```bash
cd inventory/backend
npm run build
# or
npx tsc

# Run
node dist/index.js
```

### Frontend (Next.js)

```bash
cd my-app
npm run build
npm start
```

**Note:** In production, update `CORS` in `src/app.ts` to allow only trusted domains:

```typescript
res.header("Access-Control-Allow-Origin", "https://yourdomain.com");
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| CORS errors | Backend CORS already enabled; ensure backend runs on port 3000 |
| `/api` proxy not working | Verify `next.config.ts` rewrites or `vite.config.ts` proxy config |
| MongoDB connection failed | Check `MONGODB_URI` in `.env` and ensure MongoDB is running |
| JWT auth failing | Check `JWT_SECRET` matches between frontend (client) and backend |
| Stock not updating | Verify backend is handling stock transactions in order/quick-add endpoints |

## Next Steps

1. **Admin Dashboard:** Dashboard with sales analytics, low-stock alerts, inventory summary
2. **History & Export:** Order/transaction history with filtering, sorting, export (XLS/PDF)
3. **Reconciliation UI:** Admin panel for reconciling quick-add logs with multi-product adjustments
4. **User Management:** Admin page for managing sellers (create, edit, delete)
5. **Billing Receipt:** Generate and print receipts after order creation
6. **Mobile Optimization:** Responsive design for tablet/mobile POS usage

## Notes

- Currently using local JWT for development. For production, consider integrating OAuth2 or NextAuth for extensibility.
- All API responses follow the format: `{ success: boolean, data?: T, error?: { message: string } }`
- The query engine supports complex nested filters; see `QUERY_ENGINE_DOCUMENTATION.md` in backend for details.
