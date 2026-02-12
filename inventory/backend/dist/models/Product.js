"use strict";
/**
 * PRODUCT MODEL
 * Example domain model with MongoDB schema
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Product = void 0;
const mongoose_1 = require("mongoose");
/**
 * Product MongoDB Schema
 */
const productSchema = new mongoose_1.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
    },
    sku: {
        type: String,
        required: true,
        unique: true,
    },
    name: {
        type: String,
        required: true,
        index: true,
    },
    description: {
        type: String,
        default: null,
    },
    category: {
        type: String,
        required: true,
        index: true,
    },
    price: {
        type: Number,
        required: true,
        index: true,
    },
    cost: {
        type: Number,
        default: null,
    },
    stock: {
        type: Number,
        required: true,
        default: 0,
        index: true,
    },
    status: {
        type: String,
        enum: ["active", "inactive", "discontinued"],
        default: "active",
        index: true,
    },
    tags: {
        type: [String],
        default: [],
    },
    images: [
        {
            url: String,
            alt: String,
        },
    ],
    metadata: {
        type: mongoose_1.Schema.Types.Mixed,
        default: null,
    },
    deletedAt: {
        type: Date,
        default: null,
        index: true,
    },
}, {
    timestamps: true,
    collection: "products",
});
// ============================================================================
// INDEXES
// ============================================================================
/**
 * Compound index for efficient searching
 */
productSchema.index({ tenantId: 1, name: 1 });
productSchema.index({ tenantId: 1, category: 1, status: 1 });
productSchema.index({ tenantId: 1, deletedAt: 1 });
/**
 * Text index for full-text search
 * Uncomment to enable text search on name and description
 */
// productSchema.index({ name: "text", description: "text" });
// ============================================================================
// VIRTUALS & METHODS
// ============================================================================
/**
 * Virtual: profit = price - cost
 */
productSchema.virtual("profit").get(function () {
    if (!this.cost)
        return 0;
    return this.price - this.cost;
});
/**
 * Virtual: margin = (profit / price) * 100
 */
productSchema.virtual("margin").get(function () {
    if (!this.cost)
        return 0;
    const profit = this.price - this.cost;
    return (profit / this.price) * 100;
});
/**
 * Instance method: is in stock
 */
productSchema.methods.isInStock = function () {
    return this.stock > 0;
};
/**
 * Instance method: is soft deleted
 */
productSchema.methods.isSoftDeleted = function () {
    return Boolean(this.deletedAt);
};
/**
 * Static method: find active products
 */
productSchema.statics.findActive = function () {
    return this.find({
        status: "active",
        $or: [{ deletedAt: null }, { deletedAt: undefined }],
    });
};
/**
 * Static method: find low stock products
 */
productSchema.statics.findLowStock = function (threshold = 10) {
    return this.find({
        stock: { $lt: threshold },
        status: "active",
        $or: [{ deletedAt: null }, { deletedAt: undefined }],
    });
};
/**
 * Pre-save hook for validation
 */
productSchema.pre("save", function (next) {
    // Ensure cost <= price
    if (this.cost && this.cost > this.price) {
        throw new Error("Cost cannot be greater than price");
    }
    // Ensure stock >= 0
    if (this.stock < 0) {
        throw new Error("Stock cannot be negative");
    }
    next();
});
// ============================================================================
// MODEL
// ============================================================================
/**
 * Product Model
 */
exports.Product = (0, mongoose_1.model)("Product", productSchema);
//# sourceMappingURL=Product.js.map