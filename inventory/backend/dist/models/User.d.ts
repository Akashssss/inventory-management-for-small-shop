/**
 * USER MODEL
 * Basic seller/admin user model with roles and authentication fields
 */
import { Model } from "mongoose";
import { BaseEntity } from "../types/query.types";
export type UserRole = "admin" | "seller";
export interface IUser extends BaseEntity {
    email: string;
    passwordHash: string;
    name?: string;
    role: UserRole;
    isActive: boolean;
    tenantId?: string;
    createdAt?: Date;
    updatedAt?: Date;
}
export declare const User: Model<IUser, {}, {}, {}, import("mongoose").Document<unknown, {}, IUser, {}, import("mongoose").DefaultSchemaOptions> & IUser & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}, any, IUser>;
export type UserModel = Model<IUser>;
//# sourceMappingURL=User.d.ts.map