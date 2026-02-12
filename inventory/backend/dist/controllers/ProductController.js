"use strict";
/**
 * PRODUCT CONTROLLER
 * Thin controller using repository pattern
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductController = void 0;
exports.createProductController = createProductController;
/**
 * Product Controller
 * Handles HTTP requests and delegates to repository
 */
class ProductController {
    constructor(repository) {
        this.repository = repository;
    }
    /**
     * GET /products
     * Advanced search with filtering, sorting, pagination
     *
     * Query parameters:
     * - page: number (default: 1)
     * - limit: number (default: 20)
     * - search: string (full-text search)
     * - sort: JSON array of { field, order }
     * - fields: JSON array of field names to select
     *
     * Request body (filter):
     * {
     *   "filter": {
     *     "logic": "and",
     *     "conditions": [...]
     *   }
     * }
     */
    async getProducts(req, res, next) {
        try {
            const { page, limit, search, fields } = req.query;
            const { filter, sort } = req.body || {};
            // Build query options
            const options = {
                filter,
                search: search,
                searchFields: ["name", "sku", "description", "category"],
                sort: typeof sort === "string"
                    ? JSON.parse(sort)
                    : sort,
                pagination: {
                    page: page ? Number(page) : 1,
                    limit: limit ? Number(limit) : 20,
                    maxLimit: 1000,
                },
                fields: typeof fields === "string"
                    ? JSON.parse(fields)
                    : fields,
                tenantId: req.context?.tenantId,
                includeSoftDeleted: req.context?.includeSoftDeleted || false,
            };
            // Execute query
            const result = await this.repository.find(options);
            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
                meta: result.meta,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /products/:id
     * Get product by ID
     */
    async getProductById(req, res, next) {
        try {
            const { id } = req.params;
            const product = await this.repository.findById(id);
            if (!product) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: "NOT_FOUND",
                        message: `Product with ID "${id}" not found`,
                    },
                });
                return;
            }
            res.status(200).json({
                success: true,
                data: product,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * POST /products
     * Create new product
     */
    async createProduct(req, res, next) {
        try {
            const { name, sku, category, price, stock } = req.body;
            // Validate required fields
            if (!name || !sku || !category || price === undefined || stock === undefined) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: "VALIDATION_ERROR",
                        message: "Missing required fields: name, sku, category, price, stock",
                    },
                });
                return;
            }
            // Create product
            const product = await this.repository.create({
                ...req.body,
                tenantId: req.context?.tenantId,
            });
            res.status(201).json({
                success: true,
                data: product,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * PUT /products/:id
     * Update product
     */
    async updateProduct(req, res, next) {
        try {
            const { id } = req.params;
            const product = await this.repository.update(id, req.body);
            res.status(200).json({
                success: true,
                data: product,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * DELETE /products/:id
     * Soft delete product
     */
    async deleteProduct(req, res, next) {
        try {
            const { id } = req.params;
            await this.repository.softDelete(id);
            res.status(200).json({
                success: true,
                message: "Product deleted",
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * POST /products/:id/restore
     * Restore soft-deleted product
     */
    async restoreProduct(req, res, next) {
        try {
            const { id } = req.params;
            await this.repository.restore(id);
            res.status(200).json({
                success: true,
                message: "Product restored",
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /products/search
     * Simple search endpoint
     */
    async searchProducts(req, res, next) {
        try {
            const { q, page, limit } = req.query;
            if (!q) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: "VALIDATION_ERROR",
                        message: "Search query (q) is required",
                    },
                });
                return;
            }
            const result = await this.repository.search(q, {
                pagination: {
                    page: page ? Number(page) : 1,
                    limit: limit ? Number(limit) : 20,
                },
                tenantId: req.context?.tenantId,
            });
            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /products/by-category/:category
     * Find products by category
     */
    async getByCategory(req, res, next) {
        try {
            const { category } = req.params;
            const { page, limit } = req.query;
            const result = await this.repository.findByCategory(category, {
                pagination: {
                    page: page ? Number(page) : 1,
                    limit: limit ? Number(limit) : 20,
                },
                tenantId: req.context?.tenantId,
            });
            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * GET /products/low-stock
     * Find low stock products
     */
    async getLowStock(req, res, next) {
        try {
            const { threshold, page, limit } = req.query;
            const result = await this.repository.findLowStock(threshold ? Number(threshold) : 10, {
                pagination: {
                    page: page ? Number(page) : 1,
                    limit: limit ? Number(limit) : 20,
                },
                tenantId: req.context?.tenantId,
            });
            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
            });
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * POST /products/advanced-search
     * Complex filtered search
     *
     * Request body:
     * {
     *   "category": "electronics",
     *   "minPrice": 100,
     *   "maxPrice": 1000,
     *   "minStock": 5
     * }
     */
    async advancedSearch(req, res, next) {
        try {
            const { category, minPrice, maxPrice, minStock } = req.body;
            const { page, limit, sort } = req.query;
            const result = await this.repository.findByAdvancedCriteria(category, minPrice, maxPrice, minStock, {
                sort: typeof sort === "string" ? JSON.parse(sort) : undefined,
                pagination: {
                    page: page ? Number(page) : 1,
                    limit: limit ? Number(limit) : 20,
                },
                tenantId: req.context?.tenantId,
            });
            res.status(200).json({
                success: true,
                data: result.data,
                pagination: result.pagination,
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ProductController = ProductController;
/**
 * FACTORY FUNCTION
 */
function createProductController(repository) {
    return new ProductController(repository);
}
//# sourceMappingURL=ProductController.js.map