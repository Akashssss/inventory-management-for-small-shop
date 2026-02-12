/**
 * PRODUCT MODEL
 * Example domain model with MongoDB schema
 */
import { Model } from "mongoose";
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
 * Product Model
 */
export declare const Product: Model<IProduct, {}, {}, {}, import("mongoose").Document<unknown, {}, IProduct, {}, import("mongoose").DefaultSchemaOptions> & IProduct & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}, any, IProduct>;
export type ProductModel = Model<IProduct>;
//# sourceMappingURL=Product.d.ts.map