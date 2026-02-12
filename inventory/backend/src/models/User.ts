/**
 * USER MODEL
 * Basic seller/admin user model with roles and authentication fields
 */

import { Schema, model, Model } from "mongoose";
import { BaseEntity } from "../types/query.types";

export type UserRole = "admin" | "seller";

export interface IUser extends BaseEntity {
  email: string;
  passwordHash: string; // hashed password
  name?: string;
  role: UserRole;
  isActive: boolean;
  tenantId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: null },
    role: { type: String, enum: ["admin", "seller"], default: "seller" },
    isActive: { type: Boolean, default: true },
    tenantId: { type: String, default: null, index: true },
  },
  { timestamps: true, collection: "users" }
);

userSchema.methods.isAdmin = function (this: IUser) {
  return this.role === "admin";
};

export const User = model<IUser>("User", userSchema);
export type UserModel = Model<IUser>;