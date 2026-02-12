import { Pool } from "pg";
import { randomBytes } from "crypto";
import { CartService } from "./cartService";
import { OrderRepository } from "../repositories/OrderRepository";
import { ProductRepository } from "../repositories/ProductRepository";
import { PaymentService } from "./paymentService";
import { EmailService } from "./emailService";
import { InventoryService } from "./inventoryService";
import { UserRepository } from "../repositories/UserRepository";
import {
  CheckoutSession,
  CheckoutValidation,
  CheckoutTotals,
  ShippingAddressRequest,
  BillingAddressRequest,
  CheckoutFormData,
  Address,
  CreateOrderRequest,
  OrderWithItems,
  CartItemWithProduct,
} from "../types";

// Extend global interface for checkout sessions
declare global {
  var checkoutSessions: Map<string, CheckoutSession> | undefined;
}

export class CheckoutService {
  private pool: Pool;
  private cartService: CartService;
  private orderRepository: OrderRepository;
  private productRepository: ProductRepository;
  private paymentService: PaymentService;
  private emailService: EmailService;
  private inventoryService: InventoryService;
  private userRepository: UserRepository;

  constructor(pool?: Pool) {
    this.pool = pool || require("../config/database").pool;
    this.cartService = new CartService();
    this.orderRepository = new OrderRepository(this.pool);
    this.productRepository = new ProductRepository(this.pool);
    this.paymentService = new PaymentService();
    this.emailService = new EmailService();
    this.inventoryService = new InventoryService(this.pool);
    this.userRepository = new UserRepository(this.pool);
  }

  /**
   * Initialize a new checkout session
   */
  async initializeCheckout(userId: number): Promise<CheckoutSession> {
    try {
      // Get current cart
      const cart = await this.cartService.getCartWithCalculations(userId);

      if (!cart.items || cart.items.length === 0) {
        throw new Error("Cannot checkout with empty cart");
      }

      // Validate cart items are still available
      const validation = await this.validateCartForCheckout(userId);
      if (!validation.is_valid) {
        throw new Error(
          `Cart validation failed: ${validation.errors.join(", ")}`
        );
      }

      // Calculate totals
      const totals = this.calculateCheckoutTotals(cart.items);

      const checkoutSession: CheckoutSession = {
        id: this.generateSessionId(),
        user_id: userId,
        steps: [
          { step: "shipping", completed: false },
          { step: "billing", completed: false },
          { step: "payment", completed: false },
          { step: "review", completed: false },
        ],
        cart_snapshot: cart,
        totals,
        created_at: new Date(),
        expires_at: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      };

      // Store session in memory/cache (in production, use Redis)
      await this.storeCheckoutSession(checkoutSession);

      return checkoutSession;
    } catch (error) {
      console.error("Error initializing checkout:", error);
      throw error;
    }
  }

  /**
   * Update shipping address step
   */
  async updateShippingAddress(
    sessionId: string,
    userId: number,
    shippingAddress: ShippingAddressRequest
  ): Promise<CheckoutSession> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      // Validate shipping address
      this.validateShippingAddress(shippingAddress);

      // Convert to Address format
      const address: Address = {
        street: `${shippingAddress.street}${
          shippingAddress.street2 ? `, ${shippingAddress.street2}` : ""
        }`,
        city: shippingAddress.city,
        state: shippingAddress.state,
        postal_code: shippingAddress.postal_code,
        country: shippingAddress.country,
      };

      session.shipping_address = address;

      // Mark shipping step as completed
      const shippingStep = session.steps.find((s) => s.step === "shipping");
      if (shippingStep) {
        shippingStep.completed = true;
        shippingStep.data = shippingAddress;
      }

      // Recalculate totals with shipping
      session.totals = this.calculateCheckoutTotals(
        session.cart_snapshot.items,
        session.shipping_address
      );

      await this.storeCheckoutSession(session);
      return session;
    } catch (error) {
      console.error("Error updating shipping address:", error);
      throw error;
    }
  }

  /**
   * Update billing address step
   */
  async updateBillingAddress(
    sessionId: string,
    userId: number,
    billingAddress: BillingAddressRequest
  ): Promise<CheckoutSession> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      let address: Address;

      if (billingAddress.same_as_shipping && session.shipping_address) {
        address = session.shipping_address;
      } else {
        // Validate billing address
        this.validateBillingAddress(billingAddress);

        address = {
          street: `${billingAddress.street}${
            billingAddress.street2 ? `, ${billingAddress.street2}` : ""
          }`,
          city: billingAddress.city,
          state: billingAddress.state,
          postal_code: billingAddress.postal_code,
          country: billingAddress.country,
        };
      }

      session.billing_address = address;

      // Mark billing step as completed
      const billingStep = session.steps.find((s) => s.step === "billing");
      if (billingStep) {
        billingStep.completed = true;
        billingStep.data = billingAddress;
      }

      await this.storeCheckoutSession(session);
      return session;
    } catch (error) {
      console.error("Error updating billing address:", error);
      throw error;
    }
  }

  /**
   * Update payment method step
   */
  async updatePaymentMethod(
    sessionId: string,
    userId: number,
    paymentMethod: string
  ): Promise<CheckoutSession> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      session.payment_method = paymentMethod;

      // Mark payment step as completed
      const paymentStep = session.steps.find((s) => s.step === "payment");
      if (paymentStep) {
        paymentStep.completed = true;
        paymentStep.data = { payment_method: paymentMethod };
      }

      await this.storeCheckoutSession(session);
      return session;
    } catch (error) {
      console.error("Error updating payment method:", error);
      throw error;
    }
  }

  /**
   * Get checkout session for review
   */
  async getCheckoutReview(
    sessionId: string,
    userId: number
  ): Promise<CheckoutSession> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      // Validate all required steps are completed
      const requiredSteps = ["shipping", "billing", "payment"];
      const incompleteSteps = session.steps
        .filter((s) => requiredSteps.includes(s.step) && !s.completed)
        .map((s) => s.step);

      if (incompleteSteps.length > 0) {
        throw new Error(
          `Incomplete checkout steps: ${incompleteSteps.join(", ")}`
        );
      }

      // Re-validate cart items before final review
      const validation = await this.validateCartForCheckout(userId);
      if (!validation.is_valid) {
        throw new Error(
          `Cart validation failed: ${validation.errors.join(", ")}`
        );
      }

      // Mark review step as ready
      const reviewStep = session.steps.find((s) => s.step === "review");
      if (reviewStep) {
        reviewStep.completed = true;
      }

      await this.storeCheckoutSession(session);
      return session;
    } catch (error) {
      console.error("Error getting checkout review:", error);
      throw error;
    }
  }

  /**
   * Validate cart items for checkout
   */
  async validateCartForCheckout(userId: number): Promise<CheckoutValidation> {
    try {
      const cart = await this.cartService.getCartWithCalculations(userId);
      const errors: string[] = [];
      const warnings: string[] = [];

      if (!cart.items || cart.items.length === 0) {
        errors.push("Cart is empty");
        return {
          is_valid: false,
          errors,
          warnings,
          cart_items: [],
          totals: {
            subtotal: 0,
            tax_amount: 0,
            shipping_amount: 0,
            total_amount: 0,
          },
        };
      }

      // Validate each cart item
      for (const item of cart.items) {
        // Check if product is still active
        if (!item.product_is_active) {
          errors.push(`Product "${item.product_name}" is no longer available`);
          continue;
        }

        // Check stock availability
        if (item.product_stock < item.quantity) {
          if (item.product_stock === 0) {
            errors.push(`Product "${item.product_name}" is out of stock`);
          } else {
            errors.push(
              `Product "${item.product_name}" has insufficient stock. Available: ${item.product_stock}, Requested: ${item.quantity}`
            );
          }
        }

        // Check for low stock warning
        if (item.product_stock > 0 && item.product_stock < item.quantity * 2) {
          warnings.push(`Product "${item.product_name}" has low stock`);
        }
      }

      const totals = this.calculateCheckoutTotals(cart.items);

      return {
        is_valid: errors.length === 0,
        errors,
        warnings,
        cart_items: cart.items,
        totals,
      };
    } catch (error) {
      console.error("Error validating cart for checkout:", error);
      throw new Error("Failed to validate cart for checkout");
    }
  }

  /**
   * Calculate checkout totals
   */
  private calculateCheckoutTotals(
    items: CartItemWithProduct[],
    shippingAddress?: Address
  ): CheckoutTotals {
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);

    // Calculate tax (simplified - 8.5% for now)
    const tax_amount = Math.round(subtotal * 0.085 * 100) / 100;

    // Calculate shipping (simplified - free over $100, otherwise $10)
    let shipping_amount = 0;
    if (shippingAddress && subtotal < 100) {
      shipping_amount = 10.0;
    }

    const total_amount = subtotal + tax_amount + shipping_amount;

    return {
      subtotal,
      tax_amount,
      shipping_amount,
      total_amount,
    };
  }

  /**
   * Validate shipping address
   */
  private validateShippingAddress(address: ShippingAddressRequest): void {
    const errors: string[] = [];

    if (!address.first_name?.trim()) errors.push("First name is required");
    if (!address.last_name?.trim()) errors.push("Last name is required");
    if (!address.street?.trim()) errors.push("Street address is required");
    if (!address.city?.trim()) errors.push("City is required");
    if (!address.state?.trim()) errors.push("State is required");
    if (!address.postal_code?.trim()) errors.push("Postal code is required");
    if (!address.country?.trim()) errors.push("Country is required");

    // Validate postal code format (simplified)
    if (address.postal_code && !/^\d{5}(-\d{4})?$/.test(address.postal_code)) {
      errors.push("Invalid postal code format");
    }

    if (errors.length > 0) {
      throw new Error(`Invalid shipping address: ${errors.join(", ")}`);
    }
  }

  /**
   * Validate billing address
   */
  private validateBillingAddress(address: BillingAddressRequest): void {
    if (address.same_as_shipping) {
      return; // No validation needed if using shipping address
    }

    // Use same validation as shipping address
    this.validateShippingAddress(address);
  }

  /**
   * Store checkout session (in-memory for now, use Redis in production)
   */
  private async storeCheckoutSession(session: CheckoutSession): Promise<void> {
    // In production, store in Redis with expiration
    // For now, we'll store in a simple in-memory cache
    if (!global.checkoutSessions) {
      global.checkoutSessions = new Map();
    }
    global.checkoutSessions.set(session.id, session);
  }

  /**
   * Get checkout session
   */
  private async getCheckoutSession(
    sessionId: string,
    userId: number
  ): Promise<CheckoutSession> {
    if (!global.checkoutSessions) {
      global.checkoutSessions = new Map();
    }

    const session = global.checkoutSessions.get(sessionId);
    if (!session) {
      throw new Error("Checkout session not found or expired");
    }

    if (session.user_id !== userId) {
      throw new Error("Unauthorized access to checkout session");
    }

    if (new Date() > session.expires_at) {
      global.checkoutSessions.delete(sessionId);
      throw new Error("Checkout session has expired");
    }

    return session;
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return randomBytes(16).toString("hex");
  }

  /**
   * Create payment intent for checkout
   */
  async createPaymentIntent(sessionId: string, userId: number): Promise<any> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      // Validate session is ready for payment
      const requiredSteps = ["shipping", "billing"];
      const incompleteSteps = session.steps
        .filter((s) => requiredSteps.includes(s.step) && !s.completed)
        .map((s) => s.step);

      if (incompleteSteps.length > 0) {
        throw new Error(
          `Incomplete checkout steps: ${incompleteSteps.join(", ")}`
        );
      }

      // Create payment intent
      const paymentIntent = await this.paymentService.createPaymentIntent(
        session
      );

      return paymentIntent;
    } catch (error) {
      console.error("Error creating payment intent:", error);
      throw error;
    }
  }

  /**
   * Process payment and complete order
   */
  async processPaymentAndCompleteOrder(
    sessionId: string,
    userId: number,
    paymentIntentId: string,
    notes?: string
  ): Promise<OrderWithItems> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      // Final validation
      if (!session.shipping_address || !session.billing_address) {
        throw new Error("Missing required addresses");
      }

      const validation = await this.validateCartForCheckout(userId);
      if (!validation.is_valid) {
        throw new Error(
          `Cart validation failed: ${validation.errors.join(", ")}`
        );
      }

      // Verify payment was successful
      const paymentResult = await this.paymentService.getPaymentIntentStatus(
        paymentIntentId
      );
      if (!paymentResult.success) {
        throw new Error(`Payment failed: ${paymentResult.error}`);
      }

      // Generate order number
      const orderNumber = await this.orderRepository.generateOrderNumber();

      // Create order data
      const orderData = {
        user_id: userId,
        order_number: orderNumber,
        status: "processing",
        subtotal: session.totals.subtotal,
        tax_amount: session.totals.tax_amount,
        shipping_amount: session.totals.shipping_amount,
        total_amount: session.totals.total_amount,
        shipping_address: session.shipping_address,
        billing_address: session.billing_address,
        payment_method: session.payment_method,
        payment_status: "completed",
        payment_intent_id: paymentIntentId,
        notes: notes || undefined,
      };

      // Create order items from cart
      const orderItems = session.cart_snapshot.items.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        product_sku: item.product_id.toString(), // Simplified SKU
        quantity: item.quantity,
        unit_price: item.product_price,
        total_price: item.line_total,
      }));

      // Create order with items in transaction
      const order = await this.orderRepository.createOrderWithItems(
        orderData,
        orderItems
      );

      // Update inventory
      await this.inventoryService.updateInventoryForOrder(order.items);

      // Send order confirmation email
      const user = await this.userRepository.findById(userId);
      if (user) {
        await this.emailService.sendOrderConfirmation(
          order,
          user.email,
          `${user.first_name} ${user.last_name}`
        );
      }

      // Clear the cart after successful order creation
      await this.cartService.clearCart(userId);

      // Clean up checkout session
      if (global.checkoutSessions) {
        global.checkoutSessions.delete(sessionId);
      }

      return order;
    } catch (error) {
      console.error("Error processing payment and completing order:", error);
      throw error;
    }
  }

  /**
   * Complete checkout and create order (legacy method for non-Stripe payments)
   */
  async completeCheckout(
    sessionId: string,
    userId: number,
    notes?: string
  ): Promise<OrderWithItems> {
    try {
      const session = await this.getCheckoutSession(sessionId, userId);

      // Final validation
      if (!session.shipping_address || !session.billing_address) {
        throw new Error("Missing required addresses");
      }

      const validation = await this.validateCartForCheckout(userId);
      if (!validation.is_valid) {
        throw new Error(
          `Cart validation failed: ${validation.errors.join(", ")}`
        );
      }

      // Generate order number
      const orderNumber = await this.orderRepository.generateOrderNumber();

      // Create order data
      const orderData = {
        user_id: userId,
        order_number: orderNumber,
        status: "pending",
        subtotal: session.totals.subtotal,
        tax_amount: session.totals.tax_amount,
        shipping_amount: session.totals.shipping_amount,
        total_amount: session.totals.total_amount,
        shipping_address: session.shipping_address,
        billing_address: session.billing_address,
        payment_method: session.payment_method,
        payment_status: "pending",
        notes: notes || undefined,
      };

      // Create order items from cart
      const orderItems = session.cart_snapshot.items.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        product_sku: item.product_id.toString(), // Simplified SKU
        quantity: item.quantity,
        unit_price: item.product_price,
        total_price: item.line_total,
      }));

      // Create order with items in transaction
      const order = await this.orderRepository.createOrderWithItems(
        orderData,
        orderItems
      );

      // Clear the cart after successful order creation
      await this.cartService.clearCart(userId);

      // Clean up checkout session
      if (global.checkoutSessions) {
        global.checkoutSessions.delete(sessionId);
      }

      return order;
    } catch (error) {
      console.error("Error completing checkout:", error);
      throw error;
    }
  }
}
