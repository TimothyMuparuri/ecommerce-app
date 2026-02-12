import {
  CartRepository,
  CartSummary,
  CartItemWithProduct,
} from "../repositories/CartRepository";
import { ProductRepository } from "../repositories/ProductRepository";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import pool from "../config/database";

export interface CartCalculation {
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total_amount: number;
}

export interface CartWithCalculations extends CartSummary {
  calculations: CartCalculation;
}

export class CartService {
  private cartRepository: CartRepository;
  private productRepository: ProductRepository;

  // Tax and shipping configuration
  private readonly TAX_RATE = 0.08; // 8% tax rate
  private readonly FREE_SHIPPING_THRESHOLD = 100; // Free shipping over $100
  private readonly STANDARD_SHIPPING_RATE = 9.99;

  constructor() {
    const repositoryFactory = new RepositoryFactory(pool);
    this.cartRepository = repositoryFactory.getCartRepository();
    this.productRepository = repositoryFactory.getProductRepository();
  }

  async addToCart(
    userId: number,
    productId: number,
    quantity: number
  ): Promise<CartItemWithProduct[]> {
    // Validate product exists and is available
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new Error("Product not found");
    }

    if (!product.is_active) {
      throw new Error("Product is not available");
    }

    if (product.stock_quantity < quantity) {
      throw new Error(
        `Insufficient stock. Only ${product.stock_quantity} items available`
      );
    }

    // Add or update cart item
    await this.cartRepository.addOrUpdateItem(userId, productId, quantity);

    // Return updated cart
    return this.cartRepository.getCartWithProducts(userId);
  }

  async updateCartItemQuantity(
    userId: number,
    productId: number,
    quantity: number
  ): Promise<CartItemWithProduct[]> {
    if (quantity < 0) {
      throw new Error("Quantity cannot be negative");
    }

    // Validate product stock if increasing quantity
    if (quantity > 0) {
      const product = await this.productRepository.findById(productId);
      if (!product) {
        throw new Error("Product not found");
      }

      if (product.stock_quantity < quantity) {
        throw new Error(
          `Insufficient stock. Only ${product.stock_quantity} items available`
        );
      }
    }

    // Update quantity (will remove item if quantity is 0)
    await this.cartRepository.updateQuantity(userId, productId, quantity);

    // Return updated cart
    return this.cartRepository.getCartWithProducts(userId);
  }

  async removeFromCart(
    userId: number,
    productId: number
  ): Promise<CartItemWithProduct[]> {
    const removed = await this.cartRepository.removeItem(userId, productId);
    if (!removed) {
      throw new Error("Item not found in cart");
    }

    // Return updated cart
    return this.cartRepository.getCartWithProducts(userId);
  }

  async getCart(userId: number): Promise<CartItemWithProduct[]> {
    return this.cartRepository.getCartWithProducts(userId);
  }

  async getCartSummary(userId: number): Promise<CartSummary> {
    return this.cartRepository.getCartSummary(userId);
  }

  async getCartWithCalculations(userId: number): Promise<CartWithCalculations> {
    const summary = await this.cartRepository.getCartSummary(userId);
    const calculations = this.calculateCartTotals(summary.subtotal);

    return {
      ...summary,
      calculations,
    };
  }

  async clearCart(userId: number): Promise<void> {
    await this.cartRepository.clearCart(userId);
  }

  async validateCart(userId: number): Promise<{
    valid_items: CartItemWithProduct[];
    invalid_items: CartItemWithProduct[];
    has_invalid_items: boolean;
  }> {
    const validation = await this.cartRepository.validateCartItems(userId);

    return {
      ...validation,
      has_invalid_items: validation.invalid_items.length > 0,
    };
  }

  async removeInvalidItems(userId: number): Promise<number> {
    return this.cartRepository.removeInvalidItems(userId);
  }

  private calculateCartTotals(subtotal: number): CartCalculation {
    // Calculate tax
    const tax_amount = Math.round(subtotal * this.TAX_RATE * 100) / 100;

    // Calculate shipping
    const shipping_amount =
      subtotal >= this.FREE_SHIPPING_THRESHOLD
        ? 0
        : this.STANDARD_SHIPPING_RATE;

    // Calculate total
    const total_amount =
      Math.round((subtotal + tax_amount + shipping_amount) * 100) / 100;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      tax_amount,
      shipping_amount,
      total_amount,
    };
  }

  async getCartItemCount(userId: number): Promise<number> {
    return this.cartRepository.getCartItemCount(userId);
  }

  async prepareCheckout(userId: number): Promise<{
    cart: CartWithCalculations;
    validation: {
      valid_items: CartItemWithProduct[];
      invalid_items: CartItemWithProduct[];
      has_invalid_items: boolean;
    };
    can_proceed: boolean;
    errors: string[];
  }> {
    // Get cart with calculations
    const cart = await this.getCartWithCalculations(userId);

    // Validate cart items
    const validation = await this.validateCart(userId);

    // Collect validation errors
    const errors: string[] = [];

    // Check if cart is empty
    if (cart.items.length === 0) {
      errors.push("Cart is empty");
    }

    // Check for invalid items
    if (validation.has_invalid_items) {
      errors.push(
        "Some items in your cart are no longer available or out of stock"
      );
    }

    // Check minimum order amount (optional business rule)
    const minimumOrderAmount = 10; // $10 minimum order
    if (cart.subtotal < minimumOrderAmount) {
      errors.push(`Minimum order amount is $${minimumOrderAmount}`);
    }

    // Check if checkout can proceed
    const can_proceed = errors.length === 0;

    return {
      cart,
      validation,
      can_proceed,
      errors,
    };
  }

  async validateCartForCheckout(userId: number): Promise<{
    is_valid: boolean;
    errors: string[];
    warnings: string[];
    updated_items: CartItemWithProduct[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Get current cart items with product details
    const cartItems = await this.cartRepository.getCartWithProducts(userId);

    if (cartItems.length === 0) {
      errors.push("Cart is empty");
      return {
        is_valid: false,
        errors,
        warnings,
        updated_items: [],
      };
    }

    const updatedItems: CartItemWithProduct[] = [];

    // Validate each item
    for (const item of cartItems) {
      // Check if product is still active
      if (!item.product_is_active) {
        errors.push(`${item.product_name} is no longer available`);
        continue;
      }

      // Check stock availability
      if (item.product_stock < item.quantity) {
        if (item.product_stock === 0) {
          errors.push(`${item.product_name} is out of stock`);
        } else {
          // Automatically adjust quantity to available stock
          const updatedItem = { ...item, quantity: item.product_stock };
          updatedItem.line_total =
            updatedItem.quantity * updatedItem.product_price;
          updatedItems.push(updatedItem);

          warnings.push(
            `${item.product_name} quantity reduced from ${item.quantity} to ${item.product_stock} (limited stock)`
          );

          // Update the cart item in database
          await this.cartRepository.updateQuantity(
            userId,
            item.product_id,
            item.product_stock
          );
        }
      } else {
        updatedItems.push(item);
      }
    }

    return {
      is_valid: errors.length === 0,
      errors,
      warnings,
      updated_items: updatedItems,
    };
  }

  async reserveInventoryForCheckout(userId: number): Promise<{
    success: boolean;
    reserved_items: { product_id: number; quantity: number }[];
    errors: string[];
  }> {
    // This is a placeholder for inventory reservation logic
    // In a real system, you might want to temporarily reserve inventory
    // during checkout to prevent overselling

    const cartItems = await this.cartRepository.getCartWithProducts(userId);
    const reserved_items: { product_id: number; quantity: number }[] = [];
    const errors: string[] = [];

    // Validate final stock levels before reservation
    for (const item of cartItems) {
      if (!item.product_is_active) {
        errors.push(`${item.product_name} is no longer available`);
        continue;
      }

      if (item.product_stock < item.quantity) {
        errors.push(
          `${item.product_name} has insufficient stock (${item.product_stock} available, ${item.quantity} requested)`
        );
        continue;
      }

      reserved_items.push({
        product_id: item.product_id,
        quantity: item.quantity,
      });
    }

    return {
      success: errors.length === 0,
      reserved_items,
      errors,
    };
  }
}
