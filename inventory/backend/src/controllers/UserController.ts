import { Request, Response, NextFunction } from "express";
import { User } from "@/models/User";
import { hashPassword, comparePassword } from "@/lib/auth";

export class UserController {
  async listUsers(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const tenantId = req.context?.tenantId;
      const users = await User.find({ tenantId }).select("-passwordHash").sort({ createdAt: -1 }).exec();
      res.status(200).json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  }

  async getUser(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const userId = req.params.id;
      const user = await User.findById(userId).select("-passwordHash").exec();

      if (!user) {
        res.status(404).json({ success: false, error: { message: "User not found" } });
        return;
      }

      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async updateUser(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const userId = req.params.id;
      const { name, role, isActive, password } = req.body;

      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (role !== undefined) updateData.role = role;
      if (isActive !== undefined) updateData.isActive = isActive;
      if (password) updateData.passwordHash = await hashPassword(password);

      const user = await User.findByIdAndUpdate(userId, updateData, { new: true }).select("-passwordHash").exec();

      if (!user) {
        res.status(404).json({ success: false, error: { message: "User not found" } });
        return;
      }

      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async deleteUser(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const userId = req.params.id;
      const user = await User.findByIdAndDelete(userId).exec();

      if (!user) {
        res.status(404).json({ success: false, error: { message: "User not found" } });
        return;
      }

      res.status(200).json({ success: true, message: "User deleted" });
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const userId = req.context?.user?._id;
      const { name } = req.body;

      const updateData: any = {};
      if (name !== undefined) updateData.name = name;

      const user = await User.findByIdAndUpdate(userId, updateData, { new: true }).select("-passwordHash").exec();

      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req: Request & { context?: any }, res: Response, next: NextFunction) {
    try {
      const userId = req.context?.user?._id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ success: false, error: { message: "currentPassword and newPassword are required" } });
        return;
      }

      const user = await User.findById(userId).exec();
      if (!user) {
        res.status(404).json({ success: false, error: { message: "User not found" } });
        return;
      }

      const isPasswordValid = await comparePassword(currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        res.status(401).json({ success: false, error: { message: "Current password is incorrect" } });
        return;
      }

      user.passwordHash = await hashPassword(newPassword);
      await user.save();

      res.status(200).json({ success: true, message: "Password changed" });
    } catch (err) {
      next(err);
    }
  }
}

export function createUserController() {
  return new UserController();
}
