/**
 * EXPRESS APP SETUP
 * Complete initialization of the query engine system
 */

import express, { Express, Request, Response, NextFunction } from "express";
import { createQueryEngine } from "@/core";
import { applySecurityMiddleware, applyAuthMiddleware } from "@/middleware/securityMiddleware";
import { errorHandler } from "@/exceptions/AppException";
import { ProductRepository, productFieldSchema } from "@/repositories/ProductRepository";
import { ProductController } from "@/controllers/ProductController";
import authRoutes from "@/routes/authRoutes";
import orderRoutes from "@/routes/orderRoutes";
import quickAddRoutes from "@/routes/quickAddRoutes";
import userRoutes from "@/routes/userRoutes";

/**
 * Initialize and configure Express app with query engine
 */
export function createApp(): Express {
  const app = express();

  // ========================================================================
  // MIDDLEWARE SETUP
  // ========================================================================

  // Body parser
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // CORS middleware (allow all origins for development)
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Access-Token");
    if (req.method === "OPTIONS") res.sendStatus(200);
    else next();
  });

  // Security & tenant/auth middleware
  applySecurityMiddleware(app);

  // ========================================================================
  // QUERY ENGINE INITIALIZATION
  // ========================================================================

  const queryEngine = createQueryEngine(
    true, // enableValidation
    process.env.NODE_ENV === "development" // enableQueryLogging
  );

  // Register field schemas
  queryEngine.registerFieldSchema("products", productFieldSchema);

  // Optional: Customize query engine
  if (process.env.MAX_QUERY_COMPLEXITY) {
    queryEngine.setMaxQueryComplexity(
      Number(process.env.MAX_QUERY_COMPLEXITY)
    );
  }

  // ========================================================================
  // REPOSITORIES
  // ========================================================================

  const productRepository = new ProductRepository(queryEngine);

  // ========================================================================
  // CONTROLLERS
  // ========================================================================

  const productController = new ProductController(productRepository);

  // ========================================================================
  // ROUTES - PRODUCTS
  // ========================================================================

  const productsRouter = express.Router();

  // Special routes first (must come before /:id routes)
  // GET /api/products/low-stock - Low stock
  productsRouter.get("/low-stock", (req, res, next) =>
    productController.getLowStock(req, res, next)
  );

  // GET /api/products/search - Search
  productsRouter.get("/search", (req, res, next) =>
    productController.searchProducts(req, res, next)
  );

  // POST /api/products/advanced-search - Advanced search
  productsRouter.post("/advanced-search", (req, res, next) =>
    productController.advancedSearch(req, res, next)
  );

  // GET /api/products/category/:category - By category
  productsRouter.get("/category/:category", (req, res, next) =>
    productController.getByCategory(req, res, next)
  );

  // Root routes
  // GET /api/products - List with advanced filtering
  productsRouter.get("/", (req, res, next) =>
    productController.getProducts(req, res, next)
  );

  // POST /api/products - Create
  productsRouter.post("/", (req, res, next) =>
    productController.createProduct(req, res, next)
  );

  // ID-based routes
  // GET /api/products/:id - Get by ID
  productsRouter.get("/:id", (req, res, next) =>
    productController.getProductById(req, res, next)
  );

  // PUT /api/products/:id - Update
  productsRouter.put("/:id", (req, res, next) =>
    productController.updateProduct(req, res, next)
  );

  // DELETE /api/products/:id - Soft delete
  productsRouter.delete("/:id", (req, res, next) =>
    productController.deleteProduct(req, res, next)
  );

  // POST /api/products/:id/restore - Restore
  productsRouter.post("/:id/restore", (req, res, next) =>
    productController.restoreProduct(req, res, next)
  );

  app.use("/api/products", applyAuthMiddleware, productsRouter);

  // AUTH ROUTES (NO AUTH REQUIRED - signup/login endpoints)
  app.use("/api/auth", authRoutes);

  // ORDERS (REQUIRES AUTH)
  app.use("/api/orders", applyAuthMiddleware, orderRoutes);

  // QUICK ADD / RECONCILIATION (REQUIRES AUTH)
  app.use("/api/quick", applyAuthMiddleware, quickAddRoutes);

  // USERS (REQUIRES AUTH)
  app.use("/api/users", applyAuthMiddleware, userRoutes);

  // ========================================================================
  // HEALTH CHECK
  // ========================================================================

  app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
    });
  });

  // ========================================================================
  // 404 HANDLER
  // ========================================================================

  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Route ${req.method} ${req.path} not found`,
      },
    });
  });

  // ========================================================================
  // ERROR HANDLER (MUST BE LAST)
  // ========================================================================

  app.use((error: any, req: Request, res: Response, next: NextFunction) => {
    errorHandler(error, req, res, next);
  });

  return app;
}

/**
 * Start server
 */
export function startServer(port: number = 3000): void {
  const app = createApp();

  app.listen(port, () => {
    console.log(`✅ Server running on http://localhost:${port}`);
    console.log(`📚 API Documentation: http://localhost:${port}/api-docs`);
    console.log(`🏥 Health check: http://localhost:${port}/health`);
  });
}

// ============================================================================
// USAGE IN MAIN.TS
// ============================================================================

/**
 * main.ts
 *
 * import { startServer } from '@/app';
 *
 * const PORT = process.env.PORT || 3000;
 * startServer(Number(PORT));
 */
