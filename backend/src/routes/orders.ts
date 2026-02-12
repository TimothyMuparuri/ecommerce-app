import express, { Response, Request } from "express";
import { authenticateToken, AuthenticatedRequest } from "../middleware/auth";
import { CheckoutService } from "../services/checkoutService";
import { OrderRepository } from "../repositories/OrderRepository";
import { PaymentService } from "../services/paymentService";
import {
  ApiResponse,
  ShippingAddressRequest,
  BillingAddressRequest,
  CheckoutFormData,
  CheckoutSession,
} from "../types";

const router = express.Router();
const checkoutService = new CheckoutService();
import pool from "../config/database";
const orderRepository = new OrderRepository(pool);
const paymentService = new PaymentService();

// Initialize checkout session
router.post(
  "/checkout/init",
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

      const session = await checkoutService.initializeCheckout(userId);

      res.status(201).json({
        success: true,
        data: session,
      } as ApiResponse);
    } catch (error) {
      console.error("Error initializing checkout:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("empty cart") ||
          error.message.includes("validation failed")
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
        error: { message: "Failed to initialize checkout" },
      } as ApiResponse);
    }
  }
);

// Update shipping address
router.put(
  "/checkout/:sessionId/shipping",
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

      const { sessionId } = req.params;
      const shippingAddress: ShippingAddressRequest = req.body;

      // Validate required fields
      if (
        !shippingAddress.first_name ||
        !shippingAddress.last_name ||
        !shippingAddress.street ||
        !shippingAddress.city ||
        !shippingAddress.state ||
        !shippingAddress.postal_code ||
        !shippingAddress.country
      ) {
        res.status(400).json({
          success: false,
          error: { message: "Missing required shipping address fields" },
        } as ApiResponse);
        return;
      }

      const session = await checkoutService.updateShippingAddress(
        sessionId,
        userId,
        shippingAddress
      );

      res.json({
        success: true,
        data: session,
      } as ApiResponse);
    } catch (error) {
      console.error("Error updating shipping address:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("Invalid")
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
        error: { message: "Failed to update shipping address" },
      } as ApiResponse);
    }
  }
);

// Update billing address
router.put(
  "/checkout/:sessionId/billing",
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

      const { sessionId } = req.params;
      const billingAddress: BillingAddressRequest = req.body;

      // Validate required fields (unless same as shipping)
      if (!billingAddress.same_as_shipping) {
        if (
          !billingAddress.first_name ||
          !billingAddress.last_name ||
          !billingAddress.street ||
          !billingAddress.city ||
          !billingAddress.state ||
          !billingAddress.postal_code ||
          !billingAddress.country
        ) {
          res.status(400).json({
            success: false,
            error: { message: "Missing required billing address fields" },
          } as ApiResponse);
          return;
        }
      }

      const session = await checkoutService.updateBillingAddress(
        sessionId,
        userId,
        billingAddress
      );

      res.json({
        success: true,
        data: session,
      } as ApiResponse);
    } catch (error) {
      console.error("Error updating billing address:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("Invalid")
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
        error: { message: "Failed to update billing address" },
      } as ApiResponse);
    }
  }
);

// Update payment method
router.put(
  "/checkout/:sessionId/payment",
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

      const { sessionId } = req.params;
      const { payment_method } = req.body;

      if (!payment_method) {
        res.status(400).json({
          success: false,
          error: { message: "Payment method is required" },
        } as ApiResponse);
        return;
      }

      const session = await checkoutService.updatePaymentMethod(
        sessionId,
        userId,
        payment_method
      );

      res.json({
        success: true,
        data: session,
      } as ApiResponse);
    } catch (error) {
      console.error("Error updating payment method:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized")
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
        error: { message: "Failed to update payment method" },
      } as ApiResponse);
    }
  }
);

// Get checkout review
router.get(
  "/checkout/:sessionId/review",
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

      const { sessionId } = req.params;

      const session = await checkoutService.getCheckoutReview(
        sessionId,
        userId
      );

      res.json({
        success: true,
        data: session,
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting checkout review:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("Incomplete")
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
        error: { message: "Failed to get checkout review" },
      } as ApiResponse);
    }
  }
);

// Validate cart for checkout
router.get(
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

      const validation = await checkoutService.validateCartForCheckout(userId);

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

// Create payment intent
router.post(
  "/checkout/:sessionId/payment-intent",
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

      const { sessionId } = req.params;

      const paymentIntent = await checkoutService.createPaymentIntent(
        sessionId,
        userId
      );

      res.json({
        success: true,
        data: paymentIntent,
      } as ApiResponse);
    } catch (error) {
      console.error("Error creating payment intent:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("Incomplete")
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
        error: { message: "Failed to create payment intent" },
      } as ApiResponse);
    }
  }
);

// Process payment and complete order
router.post(
  "/checkout/:sessionId/process-payment",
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

      const { sessionId } = req.params;
      const { payment_intent_id, notes } = req.body;

      if (!payment_intent_id) {
        res.status(400).json({
          success: false,
          error: { message: "Payment intent ID is required" },
        } as ApiResponse);
        return;
      }

      const order = await checkoutService.processPaymentAndCompleteOrder(
        sessionId,
        userId,
        payment_intent_id,
        notes
      );

      res.status(201).json({
        success: true,
        data: order,
      } as ApiResponse);
    } catch (error) {
      console.error("Error processing payment and completing order:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("validation failed") ||
          error.message.includes("Missing required") ||
          error.message.includes("Payment failed")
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
        error: { message: "Failed to process payment and complete order" },
      } as ApiResponse);
    }
  }
);

// Complete checkout and create order (legacy method)
router.post(
  "/checkout/:sessionId/complete",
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

      const { sessionId } = req.params;
      const { notes } = req.body;

      const order = await checkoutService.completeCheckout(
        sessionId,
        userId,
        notes
      );

      res.status(201).json({
        success: true,
        data: order,
      } as ApiResponse);
    } catch (error) {
      console.error("Error completing checkout:", error);

      if (error instanceof Error) {
        if (
          error.message.includes("not found") ||
          error.message.includes("expired") ||
          error.message.includes("Unauthorized") ||
          error.message.includes("validation failed") ||
          error.message.includes("Missing required")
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
        error: { message: "Failed to complete checkout" },
      } as ApiResponse);
    }
  }
);

// Create order directly (simplified checkout)
router.post(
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

      const {
        items,
        shipping_address,
        billing_address,
        payment_method,
        phone_number,
      } = req.body;

      // Validate required fields
      if (!items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({
          success: false,
          error: { message: "Order items are required" },
        } as ApiResponse);
        return;
      }

      if (!shipping_address || !billing_address) {
        res.status(400).json({
          success: false,
          error: { message: "Shipping and billing addresses are required" },
        } as ApiResponse);
        return;
      }

      // Validate phone number for EcoCash payments
      if (payment_method === "ecocash" && !phone_number) {
        res.status(400).json({
          success: false,
          error: { message: "Phone number is required for EcoCash payments" },
        } as ApiResponse);
        return;
      }

      // Calculate totals
      const subtotal = items.reduce(
        (sum: number, item: any) => sum + item.unit_price * item.quantity,
        0
      );
      const tax_amount = Math.round(subtotal * 0.085 * 100) / 100;
      const shipping_amount = subtotal < 100 ? 10.0 : 0;
      const total_amount = subtotal + tax_amount + shipping_amount;

      // Generate order number
      const orderNumber = await orderRepository.generateOrderNumber();

      // Create payment intent for EcoCash
      let client_secret = "";
      if (payment_method === "ecocash") {
        const checkoutSession: CheckoutSession = {
          id: `session_${Date.now()}`,
          user_id: userId,
          steps: [],
          cart_snapshot: {
            items: items.map((item: any) => ({
              id: item.product_id,
              user_id: userId,
              product_id: item.product_id,
              quantity: item.quantity,
              created_at: new Date(),
              updated_at: new Date(),
              product_name: item.product_name || `Product ${item.product_id}`,
              product_slug: `product-${item.product_id}`,
              product_price: item.unit_price,
              product_image: undefined,
              product_stock: 100, // Default stock
              product_is_active: true,
              line_total: item.unit_price * item.quantity,
            })),
            subtotal,
            item_count: items.reduce(
              (sum: number, item: any) => sum + item.quantity,
              0
            ),
            total_quantity: items.reduce(
              (sum: number, item: any) => sum + item.quantity,
              0
            ),
          },
          totals: {
            total_amount,
            subtotal,
            tax_amount,
            shipping_amount,
          },
          created_at: new Date(),
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        };

        const paymentIntent = await paymentService.createPaymentIntent(
          checkoutSession
        );
        client_secret =
          paymentIntent.client_secret || `eco_${Date.now()}_secret`;
      } else {
        // For other payment methods, create a mock client_secret
        client_secret = `pi_mock_${Date.now()}_secret_${Math.random()
          .toString(36)
          .substring(2, 11)}`;
      }

      // Create order data
      const orderData = {
        user_id: userId,
        order_number: orderNumber,
        status: "pending",
        subtotal,
        tax_amount,
        shipping_amount,
        total_amount,
        shipping_address,
        billing_address,
        payment_method: payment_method || "ecocash",
        payment_status: "pending",
        phone_number: phone_number || null,
      };

      // Create order items
      const orderItems = items.map((item: any) => ({
        product_id: item.product_id,
        product_name: item.product_name || `Product ${item.product_id}`,
        product_sku: item.product_id.toString(),
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.unit_price * item.quantity,
      }));

      // Create order with items
      const order = await orderRepository.createOrderWithItems(
        orderData,
        orderItems
      );

      res.status(201).json({
        success: true,
        data: {
          order,
          client_secret,
        },
      } as ApiResponse);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to create order" },
      } as ApiResponse);
    }
  }
);

// Get user's orders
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

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const orders = await orderRepository.findByUserId(userId, limit, offset);
      const totalCount = await orderRepository.countByUserId(userId);

      res.json({
        success: true,
        data: orders,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting user orders:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve orders" },
      } as ApiResponse);
    }
  }
);

// Get specific order by ID
router.get(
  "/:orderId",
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

      const orderId = parseInt(req.params.orderId);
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

      // Verify order belongs to user
      if (order.user_id !== userId) {
        res.status(403).json({
          success: false,
          error: { message: "Access denied" },
        } as ApiResponse);
        return;
      }

      res.json({
        success: true,
        data: order,
      } as ApiResponse);
    } catch (error) {
      console.error("Error getting order:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to retrieve order" },
      } as ApiResponse);
    }
  }
);

// EcoCash payment endpoint (simplified for frontend compatibility)
router.post(
  "/ecocash-payment",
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

      const { order_id, customer_msisdn, amount, currency = "USD" } = req.body;

      if (!order_id || !customer_msisdn || !amount) {
        res.status(400).json({
          success: false,
          error: {
            message:
              "Order ID, customer mobile number, and amount are required",
          },
        } as ApiResponse);
        return;
      }

      // Validate phone number format
      if (!paymentService.validatePhoneNumber(customer_msisdn)) {
        res.status(400).json({
          success: false,
          error: {
            message:
              "Invalid phone number format. Use format: 263XXXXXXXXX or 07XXXXXXXX",
          },
        } as ApiResponse);
        return;
      }

      // Format phone number
      const formattedPhoneNumber =
        paymentService.formatPhoneNumber(customer_msisdn);

      // Generate payment intent ID
      const paymentIntentId = `eco_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 11)}`;

      // Process EcoCash payment
      const paymentResult = await paymentService.processEcoCashPayment(
        formattedPhoneNumber,
        amount,
        paymentIntentId,
        currency
      );

      if (paymentResult.success) {
        // Update order with payment intent ID
        try {
          await orderRepository.updateOrderPaymentIntent(
            order_id,
            paymentIntentId
          );
        } catch (updateError) {
          console.error(
            "Error updating order with payment intent:",
            updateError
          );
          // Continue anyway, as payment was initiated
        }

        res.json({
          success: true,
          data: {
            payment_intent_id: paymentResult.payment_intent_id,
            transaction_id: paymentResult.transaction_id,
            status: "payment_initiated",
            message:
              "Payment request sent to your phone. Please complete the payment on your EcoCash app.",
          },
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: {
            message: paymentResult.error || "Payment initiation failed",
          },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error processing EcoCash payment:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to process payment" },
      } as ApiResponse);
    }
  }
);

// EcoCash payment confirmation endpoint
router.post(
  "/ecocash/confirm-payment",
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

      const { payment_intent_id, phone_number, amount } = req.body;

      if (!payment_intent_id || !phone_number || !amount) {
        res.status(400).json({
          success: false,
          error: {
            message: "Payment intent ID, phone number, and amount are required",
          },
        } as ApiResponse);
        return;
      }

      // Validate phone number format
      if (!paymentService.validatePhoneNumber(phone_number)) {
        res.status(400).json({
          success: false,
          error: {
            message: "Invalid phone number format. Use format: 263XXXXXXXXX",
          },
        } as ApiResponse);
        return;
      }

      // Format phone number
      const formattedPhoneNumber =
        paymentService.formatPhoneNumber(phone_number);

      // Confirm payment with EcoCash
      const paymentResult = await paymentService.confirmPaymentIntent(
        payment_intent_id,
        formattedPhoneNumber,
        amount
      );

      if (paymentResult.success) {
        res.json({
          success: true,
          data: {
            payment_intent_id: paymentResult.payment_intent_id,
            status: "payment_initiated",
            message:
              "Payment request sent to your phone. Please complete the payment on your EcoCash app.",
          },
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: {
            message: paymentResult.error || "Payment confirmation failed",
          },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error confirming EcoCash payment:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to confirm payment" },
      } as ApiResponse);
    }
  }
);

// EcoCash payment verification endpoint
router.get(
  "/ecocash/verify-payment/:paymentIntentId",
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

      const { paymentIntentId } = req.params;

      if (!paymentIntentId) {
        res.status(400).json({
          success: false,
          error: { message: "Payment intent ID is required" },
        } as ApiResponse);
        return;
      }

      // Get payment status from EcoCash
      const paymentResult = await paymentService.getPaymentIntentStatus(
        paymentIntentId
      );

      if (paymentResult.success) {
        // Update order status to completed
        // Note: In a real implementation, you'd find the order by payment_intent_id
        // and update its status to 'completed' and payment_status to 'completed'

        res.json({
          success: true,
          data: {
            payment_intent_id: paymentResult.payment_intent_id,
            status: "completed",
            message: "Payment verified successfully",
          },
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: {
            message: paymentResult.error || "Payment verification failed",
          },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error verifying EcoCash payment:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to verify payment" },
      } as ApiResponse);
    }
  }
);

// EcoCash refund endpoint
router.post(
  "/ecocash/refund",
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

      const { original_transaction_reference, phone_number, amount, reason } =
        req.body;

      if (!original_transaction_reference || !phone_number || !amount) {
        res.status(400).json({
          success: false,
          error: {
            message:
              "Original transaction reference, phone number, and amount are required",
          },
        } as ApiResponse);
        return;
      }

      // Validate phone number format
      if (!paymentService.validatePhoneNumber(phone_number)) {
        res.status(400).json({
          success: false,
          error: {
            message: "Invalid phone number format. Use format: 263XXXXXXXXX",
          },
        } as ApiResponse);
        return;
      }

      // Format phone number
      const formattedPhoneNumber =
        paymentService.formatPhoneNumber(phone_number);

      // Process refund
      const refundResult = await paymentService.createRefund(
        original_transaction_reference,
        amount,
        reason
      );

      if (refundResult.success) {
        res.json({
          success: true,
          data: {
            refund_id: refundResult.refund_id,
            amount_refunded: refundResult.amount_refunded,
            status: "refund_processed",
            message: "Refund processed successfully",
          },
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: { message: refundResult.error || "Refund processing failed" },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error processing EcoCash refund:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to process refund" },
      } as ApiResponse);
    }
  }
);

// EcoCash transaction lookup endpoint
router.post(
  "/ecocash/lookup",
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

      const { phone_number, source_reference } = req.body;

      if (!phone_number || !source_reference) {
        res.status(400).json({
          success: false,
          error: { message: "Phone number and source reference are required" },
        } as ApiResponse);
        return;
      }

      // Validate phone number format
      if (!paymentService.validatePhoneNumber(phone_number)) {
        res.status(400).json({
          success: false,
          error: {
            message: "Invalid phone number format. Use format: 263XXXXXXXXX",
          },
        } as ApiResponse);
        return;
      }

      // Format phone number
      const formattedPhoneNumber =
        paymentService.formatPhoneNumber(phone_number);

      // Lookup transaction
      const lookupResult = await paymentService.lookupTransaction(
        formattedPhoneNumber,
        source_reference
      );

      if (lookupResult.success) {
        res.json({
          success: true,
          data: lookupResult.transaction,
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: { message: lookupResult.error || "Transaction lookup failed" },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error looking up EcoCash transaction:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to lookup transaction" },
      } as ApiResponse);
    }
  }
);

// Enhanced EcoCash payment verification with detailed transaction info
router.get(
  "/ecocash/transaction-status/:paymentIntentId",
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

      const { paymentIntentId } = req.params;
      const { phone_number } = req.query;

      if (!paymentIntentId) {
        res.status(400).json({
          success: false,
          error: { message: "Payment intent ID is required" },
        } as ApiResponse);
        return;
      }

      // Get enhanced transaction status
      const statusResult = await paymentService.getTransactionStatus(
        paymentIntentId,
        phone_number as string
      );

      if (statusResult.success) {
        res.json({
          success: true,
          data: {
            payment_intent_id: statusResult.payment_intent_id,
            status: "completed",
            transaction_details: statusResult.transactionDetails,
            message: "Transaction status retrieved successfully",
          },
        } as ApiResponse);
      } else {
        res.status(400).json({
          success: false,
          error: {
            message: statusResult.error || "Failed to get transaction status",
          },
        } as ApiResponse);
      }
    } catch (error) {
      console.error("Error getting EcoCash transaction status:", error);
      res.status(500).json({
        success: false,
        error: { message: "Failed to get transaction status" },
      } as ApiResponse);
    }
  }
);

// EcoCash webhook endpoint
router.post(
  "/webhook/ecocash",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const signature = req.headers["x-ecocash-signature"] as string;

      const webhookResult = await paymentService.handleWebhook(
        req.body,
        signature || ""
      );

      if (!webhookResult.success) {
        res.status(400).json({
          success: false,
          error: { message: webhookResult.error },
        });
        return;
      }

      if (webhookResult.event) {
        await paymentService.processWebhookEvent(webhookResult.event);
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Error handling EcoCash webhook:", error);
      res.status(500).json({
        success: false,
        error: { message: "Webhook processing failed" },
      });
    }
  }
);

export default router;
