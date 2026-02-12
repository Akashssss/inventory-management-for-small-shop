/**
 * PRODUCT MODEL
 * Example domain model with MongoDB schema
 */

import { Schema, model, Model } from "mongoose";
import { BaseEntity } from "../types/query.types";
/**
 * Product entity interface
 */
export interface IProduct extends BaseEntity {
  tenantId: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  cost?: number;
  stock: number;
  status: "active" | "inactive" | "discontinued";
  tags?: string[];
  images?: {
    url: string;
    alt?: string;
  }[];
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

/**
 * Product MongoDB Schema
 */
const productSchema = new Schema<IProduct>(
  {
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
      type: Schema.Types.Mixed,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "products",
  }
);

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
productSchema.virtual("profit").get(function (this: IProduct) {
  if (!this.cost) return 0;
  return this.price - this.cost;
});

/**
 * Virtual: margin = (profit / price) * 100
 */
productSchema.virtual("margin").get(function (this: IProduct) {
  if (!this.cost) return 0;
  const profit = this.price - this.cost;
  return (profit / this.price) * 100;
});

/**
 * Instance method: is in stock
 */
productSchema.methods.isInStock = function (this: IProduct): boolean {
  return this.stock > 0;
};

/**
 * Instance method: is soft deleted
 */
productSchema.methods.isSoftDeleted = function (this: IProduct): boolean {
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
productSchema.statics.findLowStock = function (threshold: number = 10) {
  return this.find({
    stock: { $lt: threshold },
    status: "active",
    $or: [{ deletedAt: null }, { deletedAt: undefined }],
  });
};

/**
 * Pre-save hook for validation
 */
productSchema.pre("save", function (next: any) {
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
export const Product = model<IProduct>("Product", productSchema);

export type ProductModel = Model<IProduct>;
