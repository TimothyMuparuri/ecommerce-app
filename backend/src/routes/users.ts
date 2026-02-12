import { Router, Request, Response } from "express";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import { authenticateToken, AuthenticatedRequest } from "../middleware/auth";
import { ApiResponse } from "../types";
import pool from "../config/database";
import Joi from "joi";

const router = Router();

// Initialize services
const repositoryFactory = new RepositoryFactory(pool);
const userRepository = repositoryFactory.getUserRepository();
const orderRepository = repositoryFactory.getOrderRepository();

// Validation schemas
const updateProfileSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).optional(),
  last_name: Joi.string().min(1).max(100).optional(),
  phone: Joi.string()
    .pattern(/^\+?[\d\s\-\(\)]+$/)
    .optional()
    .allow(""),
  email: Joi.string().email().optional(),
});

// GET /api/users/profile - Get user profile
router.get(
  "/profile",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { message: "Authentication required" },
        } as ApiResponse);
        return;
      }

      const user = await userRepository.findById(req.user.userId);
      if (!user) {
        res.status(404).json({
          success: false,
          error: { message: "User not found" },
        } as ApiResponse);
        return;
      }

      // Remove password hash from response
      const { password_hash: _, ...userProfile } = user;

      res.json({
        success: true,
        data: { user: userProfile },
      } as ApiResponse);
    } catch (error) {
      console.error("Get profile error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve user profile" },
      } as ApiResponse);
    }
  }
);

// PUT /api/users/profile - Update user profile
router.put(
  "/profile",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { message: "Authentication required" },
        } as ApiResponse);
        return;
      }

      // Validate request body
      const { error, value } = updateProfileSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: { message: error.details[0].message },
        } as ApiResponse);
        return;
      }

      // Check if email is being updated and if it's already taken
      if (value.email) {
        const existingUser = await userRepository.findByEmail(value.email);
        if (existingUser && existingUser.id !== req.user.userId) {
          res.status(409).json({
            success: false,
            error: { message: "Email is already in use by another account" },
          } as ApiResponse);
          return;
        }
      }

      // Update user profile
      const updatedUser = await userRepository.update(req.user.userId, value);
      if (!updatedUser) {
        res.status(404).json({
          success: false,
          error: { message: "User not found" },
        } as ApiResponse);
        return;
      }

      // Remove password hash from response
      const { password_hash: _, ...userProfile } = updatedUser;

      res.json({
        success: true,
        data: { user: userProfile },
      } as ApiResponse);
    } catch (error) {
      console.error("Update profile error:", error);

      const message =
        error instanceof Error ? error.message : "Failed to update profile";
      const statusCode = message.includes("already exists") ? 409 : 500;

      res.status(statusCode).json({
        success: false,
        error: { message },
      } as ApiResponse);
    }
  }
);

// GET /api/users/orders - Get user's order history
router.get(
  "/orders",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { message: "Authentication required" },
        } as ApiResponse);
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      // Get user's orders with pagination
      const orders = await orderRepository.findByUserId(
        req.user.userId,
        limit,
        offset
      );

      // Get total count for pagination
      const totalOrders = await orderRepository.countByUserId(req.user.userId);
      const totalPages = Math.ceil(totalOrders / limit);

      res.json({
        success: true,
        data: { orders },
        pagination: {
          page,
          limit,
          total: totalOrders,
          totalPages,
        },
      } as ApiResponse);
    } catch (error) {
      console.error("Get orders error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve order history" },
      } as ApiResponse);
    }
  }
);

// GET /api/users/orders/:id - Get specific order details
router.get(
  "/orders/:id",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { message: "Authentication required" },
        } as ApiResponse);
        return;
      }

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) {
        res.status(400).json({
          success: false,
          error: { message: "Invalid order ID" },
        } as ApiResponse);
        return;
      }

      const order = await orderRepository.findByIdWithItems(orderId);
      if (!order) {
        res.status(404).json({
          success: false,
          error: { message: "Order not found" },
        } as ApiResponse);
        return;
      }

      // Verify the order belongs to the authenticated user
      if (order.user_id !== req.user.userId) {
        res.status(403).json({
          success: false,
          error: { message: "Access denied" },
        } as ApiResponse);
        return;
      }

      res.json({
        success: true,
        data: { order },
      } as ApiResponse);
    } catch (error) {
      console.error("Get order details error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve order details" },
      } as ApiResponse);
    }
  }
);

export default router;
