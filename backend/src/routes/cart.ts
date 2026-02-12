import express, { Response } from "express";
import { authenticateToken, AuthenticatedRequest } from "../middleware/auth";
import { CartService } from "../services/cartService";
import { AddToCartRequest, ApiResponse } from "../types";

const router = express.Router();
const cartService = new CartService();

// Get user's cart
router.get(
  "/",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const cart = await cartService.getCart(userId);

      res.json({
        success: true,
        data: cart,
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting cart:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve cart" },
      } as ApiResponse);
    }
  }
);

// Get cart summary with calculations
router.get(
  "/summary",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const cartWithCalculations = await cartService.getCartWithCalculations(
        userId
      );

      res.json({
        success: true,
        data: cartWithCalculations,
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting cart summary:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve cart summary" },
      } as ApiResponse);
    }
  }
);

// Get cart item count
router.get(
  "/count",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const count = await cartService.getCartItemCount(userId);

      res.json({
        success: true,
        data: { count },
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting cart count:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve cart count" },
      } as ApiResponse);
    }
  }
);

// Add item to cart
router.post(
  "/items",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const { product_id, quantity }: AddToCartRequest = req.body;

      // Validate input
      if (!product_id || !quantity) {
        res.status(400).json({
          success: false,
          error: { message: "Product ID and quantity are required" },
        } as ApiResponse);
        return;
      }

      if (quantity <= 0) {
        res.status(400).json({
          success: false,
          error: { message: "Quantity must be greater than 0" },
        } as ApiResponse);
        return;
      }

      const cart = await cartService.addToCart(userId, product_id, quantity);

      res.status(201).json({
        success: true,
        data: cart,
      } as ApiResponse);
    } catch (error) {
      console.error("Error adding to cart:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("not available") ||
          error.message.includes("Insufficient stock")
        ) {
          res.status(400).json({
            success: false,
            error: { message: error.message },
          } as ApiResponse);
          return;
        }
      }

      res.status(500).json({
        success: false,
        error: { message: "Failed to add item to cart" },
      } as ApiResponse);
    }
  }
);

// Update cart item quantity
router.put(
  "/items/:productId",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const productId = parseInt(req.params.productId);
      const { quantity } = req.body;

      // Validate input
      if (isNaN(productId)) {
        res.status(400).json({
          success: false,
          error: { message: "Invalid product ID" },
        } as ApiResponse);
        return;
      }

      if (quantity === undefined || quantity < 0) {
        res.status(400).json({
          success: false,
          error: { message: "Valid quantity is required" },
        } as ApiResponse);
        return;
      }

      const cart = await cartService.updateCartItemQuantity(
        userId,
        productId,
        quantity
      );

      res.json({
        success: true,
        data: cart,
      } as ApiResponse);
    } catch (error) {
      console.error("Error updating cart item:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("Insufficient stock")
        ) {
          res.status(400).json({
            success: false,
            error: { message: error.message },
          } as ApiResponse);
          return;
        }
      }

      res.status(500).json({
        success: false,
        error: { message: "Failed to update cart item" },
      } as ApiResponse);
    }
  }
);

// Remove item from cart
router.delete(
  "/items/:productId",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const productId = parseInt(req.params.productId);

      // Validate input
      if (isNaN(productId)) {
        res.status(400).json({
          success: false,
          error: { message: "Invalid product ID" },
        } as ApiResponse);
        return;
      }

      const cart = await cartService.removeFromCart(userId, productId);

      res.json({
        success: true,
        data: cart,
      } as ApiResponse);
    } catch (error) {
      console.error("Error removing cart item:", error);

      if (error instanceof Error && error.message.includes("not found")) {
        res.status(404).json({
          success: false,
          error: { message: error.message },
        } as ApiResponse);
        return;
      }

      res.status(500).json({
        success: false,
        error: { message: "Failed to remove cart item" },
      } as ApiResponse);
    }
  }
);

// Clear entire cart
router.delete(
  "/",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      await cartService.clearCart(userId);

      res.json({
        success: true,
        data: { message: "Cart cleared successfully" },
      } as ApiResponse);
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to clear cart" },
      } as ApiResponse);
    }
  }
);

// Validate cart items
router.get(
  "/validate",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const validation = await cartService.validateCart(userId);

      res.json({
        success: true,
        data: validation,
      } as ApiResponse);
    } catch (error) {
      console.error("Error validating cart:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to validate cart" },
      } as ApiResponse);
    }
  }
);

// Remove invalid items from cart
router.delete(
  "/invalid",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const removedCount = await cartService.removeInvalidItems(userId);

      res.json({
        success: true,
        data: {
          message: `Removed ${removedCount} invalid items from cart`,
          removed_count: removedCount,
        },
      } as ApiResponse);
    } catch (error) {
      console.error("Error removing invalid cart items:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to remove invalid cart items" },
      } as ApiResponse);
    }
  }
);

// Prepare checkout (validate cart and get totals)
router.get(
  "/checkout/prepare",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const checkoutData = await cartService.prepareCheckout(userId);

      res.json({
        success: true,
        data: checkoutData,
      } as ApiResponse);
    } catch (error) {
      console.error("Error preparing checkout:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to prepare checkout" },
      } as ApiResponse);
    }
  }
);

// Validate cart for checkout with detailed validation
router.post(
  "/checkout/validate",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const validation = await cartService.validateCartForCheckout(userId);

      res.json({
        success: true,
        data: validation,
      } as ApiResponse);
    } catch (error) {
      console.error("Error validating cart for checkout:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to validate cart for checkout" },
      } as ApiResponse);
    }
  }
);

// Reserve inventory for checkout
router.post(
  "/checkout/reserve",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { message: "User not authenticated" },
        } as ApiResponse);
        return;
      }

      const reservation = await cartService.reserveInventoryForCheckout(userId);

      if (!reservation.success) {
        res.status(400).json({
          success: false,
          error: {
            message: "Cannot reserve inventory for checkout",
            details: reservation.errors,
          },
        } as ApiResponse);
        return;
      }

      res.json({
        success: true,
        data: reservation,
      } as ApiResponse);
    } catch (error) {
      console.error("Error reserving inventory for checkout:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to reserve inventory for checkout" },
      } as ApiResponse);
    }
  }
);

export default router;
