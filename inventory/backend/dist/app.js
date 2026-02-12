"use strict";
/**
 * EXPRESS APP SETUP
 * Complete initialization of the query engine system
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
exports.startServer = startServer;
const express_1 = __importDefault(require("express"));
const core_1 = require("@/core");
const securityMiddleware_1 = require("@/middleware/securityMiddleware");
const AppException_1 = require("@/exceptions/AppException");
const ProductRepository_1 = require("@/repositories/ProductRepository");
const ProductController_1 = require("@/controllers/ProductController");
const authRoutes_1 = __importDefault(require("@/routes/authRoutes"));
const orderRoutes_1 = __importDefault(require("@/routes/orderRoutes"));
const quickAddRoutes_1 = __importDefault(require("@/routes/quickAddRoutes"));
const userRoutes_1 = __importDefault(require("@/routes/userRoutes"));
/**
 * Initialize and configure Express app with query engine
 */
function createApp() {
    const app = (0, express_1.default)();
    // ========================================================================
    // MIDDLEWARE SETUP
    // ========================================================================
    // Body parser
    app.use(express_1.default.json({ limit: "10mb" }));
    app.use(express_1.default.urlencoded({ limit: "10mb", extended: true }));
    // CORS middleware (allow all origins for development)
    app.use((req, res, next) => {
        res.header("Access-Control-Allow-Origin", "*");
        res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Access-Token");
        if (req.method === "OPTIONS")
            res.sendStatus(200);
        else
            next();
    });
    // Security & tenant/auth middleware
    (0, securityMiddleware_1.applySecurityMiddleware)(app);
    // ========================================================================
    // QUERY ENGINE INITIALIZATION
    // ========================================================================
    const queryEngine = (0, core_1.createQueryEngine)(true, // enableValidation
    process.env.NODE_ENV === "development" // enableQueryLogging
    );
    // Register field schemas
    queryEngine.registerFieldSchema("products", ProductRepository_1.productFieldSchema);
    // Optional: Customize query engine
    if (process.env.MAX_QUERY_COMPLEXITY) {
        queryEngine.setMaxQueryComplexity(Number(process.env.MAX_QUERY_COMPLEXITY));
    }
    // ========================================================================
    // REPOSITORIES
    // ========================================================================
    const productRepository = new ProductRepository_1.ProductRepository(queryEngine);
    // ========================================================================
    // CONTROLLERS
    // ========================================================================
    const productController = new ProductController_1.ProductController(productRepository);
    // ========================================================================
    // ROUTES - PRODUCTS
    // ========================================================================
    const productsRouter = express_1.default.Router();
    // Special routes first (must come before /:id routes)
    // GET /api/products/low-stock - Low stock
    productsRouter.get("/low-stock", (req, res, next) => productController.getLowStock(req, res, next));
    // GET /api/products/search - Search
    productsRouter.get("/search", (req, res, next) => productController.searchProducts(req, res, next));
    // POST /api/products/advanced-search - Advanced search
    productsRouter.post("/advanced-search", (req, res, next) => productController.advancedSearch(req, res, next));
    // GET /api/products/category/:category - By category
    productsRouter.get("/category/:category", (req, res, next) => productController.getByCategory(req, res, next));
    // Root routes
    // GET /api/products - List with advanced filtering
    productsRouter.get("/", (req, res, next) => productController.getProducts(req, res, next));
    // POST /api/products - Create
    productsRouter.post("/", (req, res, next) => productController.createProduct(req, res, next));
    // ID-based routes
    // GET /api/products/:id - Get by ID
    productsRouter.get("/:id", (req, res, next) => productController.getProductById(req, res, next));
    // PUT /api/products/:id - Update
    productsRouter.put("/:id", (req, res, next) => productController.updateProduct(req, res, next));
    // DELETE /api/products/:id - Soft delete
    productsRouter.delete("/:id", (req, res, next) => productController.deleteProduct(req, res, next));
    // POST /api/products/:id/restore - Restore
    productsRouter.post("/:id/restore", (req, res, next) => productController.restoreProduct(req, res, next));
    app.use("/api/products", securityMiddleware_1.applyAuthMiddleware, productsRouter);
    // AUTH ROUTES (NO AUTH REQUIRED - signup/login endpoints)
    app.use("/api/auth", authRoutes_1.default);
    // ORDERS (REQUIRES AUTH)
    app.use("/api/orders", securityMiddleware_1.applyAuthMiddleware, orderRoutes_1.default);
    // QUICK ADD / RECONCILIATION (REQUIRES AUTH)
    app.use("/api/quick", securityMiddleware_1.applyAuthMiddleware, quickAddRoutes_1.default);
    // USERS (REQUIRES AUTH)
    app.use("/api/users", securityMiddleware_1.applyAuthMiddleware, userRoutes_1.default);
    // ========================================================================
    // HEALTH CHECK
    // ========================================================================
    app.get("/health", (req, res) => {
        res.status(200).json({
            status: "ok",
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV,
        });
    });
    // ========================================================================
    // 404 HANDLER
    // ========================================================================
    app.use((req, res) => {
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
    app.use((error, req, res, next) => {
        (0, AppException_1.errorHandler)(error, req, res, next);
    });
    return app;
}
/**
 * Start server
 */
function startServer(port = 3000) {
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
//# sourceMappingURL=app.js.map