import { Router, Response } from "express";
import {
  AuthenticatedRequest,
  authenticateToken,
  requireAdmin,
} from "../middleware/auth";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import { ApiResponse } from "../types";
import pool from "../config/database";

const router = Router();

// Initialize repositories
const repositoryFactory = new RepositoryFactory(pool);
const userRepository = repositoryFactory.getUserRepository();
const productRepository = repositoryFactory.getProductRepository();
const orderRepository = repositoryFactory.getOrderRepository();
const categoryRepository = repositoryFactory.getCategoryRepository();

// Apply authentication and admin middleware to all routes
router.use(authenticateToken);
router.use(requireAdmin);

// GET /api/admin/dashboard - Get dashboard metrics
router.get(
  "/dashboard",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      // Get key metrics for dashboard
      const [
        totalUsers,
        totalProducts,
        totalOrders,
        totalCategories,
        recentOrders,
        lowStockProducts,
      ] = await Promise.all([
        userRepository.count(),
        productRepository.count(),
        orderRepository.count(),
        categoryRepository.count(),
        orderRepository.findRecent(10),
        productRepository.findLowStock(10), // Products with stock < 10
      ]);

      // Calculate total revenue from recent orders
      const totalRevenue = recentOrders.reduce(
        (sum, order) => sum + parseFloat(order.total_amount.toString()),
        0
      );

      const dashboardData = {
        metrics: {
          totalUsers,
          totalProducts,
          totalOrders,
          totalCategories,
          totalRevenue: totalRevenue.toFixed(2),
        },
        recentOrders: recentOrders.slice(0, 5), // Show only 5 most recent
        lowStockProducts: lowStockProducts.slice(0, 5), // Show only 5 low stock items
        alerts: {
          lowStockCount: lowStockProducts.length,
          pendingOrdersCount: recentOrders.filter(
            (order) => order.status === "pending"
          ).length,
        },
      };

      res.json({
        success: true,
        data: dashboardData,
      } as ApiResponse);
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to load dashboard data" },
      } as ApiResponse);
    }
  }
);

// GET /api/admin/users - Get all users with pagination
router.get(
  "/users",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;

      const result = await userRepository.findAllWithPagination({
        page,
        limit,
        search,
      });

      res.json({
        success: true,
        data: result,
      } as ApiResponse);
    } catch (error) {
      console.error("Users list error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to load users" },
      } as ApiResponse);
    }
  }
);

// GET /api/admin/orders - Get all orders with pagination and filtering
router.get(
  "/orders",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const result = await orderRepository.findAllWithPagination({
        page,
        limit,
        status,
        search,
      });

      res.json({
        success: true,
        data: result,
      } as ApiResponse);
    } catch (error) {
      console.error("Orders list error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to load orders" },
      } as ApiResponse);
    }
  }
);

// PUT /api/admin/orders/:id/status - Update order status
router.put(
  "/orders/:id/status",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const orderId = parseInt(req.params.id);
      const { status } = req.body;

      if (!status) {
        res.status(400).json({
          success: false,
          error: { message: "Status is required" },
        } as ApiResponse);
        return;
      }

      const validStatuses = [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];
      if (!validStatuses.includes(status)) {
        res.status(400).json({
          success: false,
          error: { message: "Invalid status" },
        } as ApiResponse);
        return;
      }

      const success = await orderRepository.updateStatus(orderId, status);

      if (!success) {
        res.status(404).json({
          success: false,
          error: { message: "Order not found" },
        } as ApiResponse);
        return;
      }

      // Get updated order
      const updatedOrder = await orderRepository.findById(orderId);

      res.json({
        success: true,
        data: updatedOrder,
      } as ApiResponse);
    } catch (error) {
      console.error("Order status update error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to update order status" },
      } as ApiResponse);
    }
  }
);

// GET /api/admin/analytics - Get sales analytics
router.get(
  "/analytics",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const period = (req.query.period as string) || "month"; // day, week, month, year

      // This would typically involve more complex queries
      // For now, we'll return basic analytics
      const analytics = {
        period,
        salesData: {
          totalRevenue: 0,
          totalOrders: 0,
          averageOrderValue: 0,
          topProducts: [],
          salesByDay: [],
        },
        userMetrics: {
          newUsers: 0,
          returningUsers: 0,
          userGrowth: 0,
        },
      };

      res.json({
        success: true,
        data: analytics,
      } as ApiResponse);
    } catch (error) {
      console.error("Analytics error:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to load analytics" },
      } as ApiResponse);
    }
  }
);

export default router;
