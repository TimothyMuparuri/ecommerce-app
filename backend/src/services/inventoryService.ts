import { Pool } from "pg";
import { ProductRepository } from "../repositories/ProductRepository";
import { OrderItem, CartItemWithProduct } from "../types";

export interface InventoryUpdate {
  product_id: number;
  quantity_change: number;
  reason: string;
  reference_id?: string;
}

export interface InventoryReservation {
  product_id: number;
  quantity: number;
  reserved_until: Date;
  reference_id: string;
}

export interface StockCheck {
  product_id: number;
  requested_quantity: number;
  available_quantity: number;
  is_available: boolean;
}

export interface InventoryValidation {
  is_valid: boolean;
  errors: string[];
  stock_checks: StockCheck[];
}

export class InventoryService {
  private pool: Pool;
  private productRepository: ProductRepository;

  constructor(pool?: Pool) {
    this.pool = pool || require("../config/database").pool;
    this.productRepository = new ProductRepository(this.pool);
  }

  /**
   * Check stock availability for multiple items
   */
  async checkStockAvailability(
    items: CartItemWithProduct[]
  ): Promise<InventoryValidation> {
    try {
      const errors: string[] = [];
      const stockChecks: StockCheck[] = [];

      for (const item of items) {
        const product = await this.productRepository.findById(item.product_id);

        if (!product) {
          errors.push(`Product with ID ${item.product_id} not found`);
          continue;
        }

        if (!product.is_active) {
          errors.push(`Product "${product.name}" is no longer available`);
          continue;
        }

        const stockCheck: StockCheck = {
          product_id: item.product_id,
          requested_quantity: item.quantity,
          available_quantity: product.stock_quantity,
          is_available: product.stock_quantity >= item.quantity,
        };

        stockChecks.push(stockCheck);

        if (!stockCheck.is_available) {
          if (product.stock_quantity === 0) {
            errors.push(`Product "${product.name}" is out of stock`);
          } else {
            errors.push(
              `Product "${product.name}" has insufficient stock. Available: ${product.stock_quantity}, Requested: ${item.quantity}`
            );
          }
        }
      }

      return {
        is_valid: errors.length === 0,
        errors,
        stock_checks: stockChecks,
      };
    } catch (error) {
      console.error("Error checking stock availability:", error);
      throw new Error("Failed to check stock availability");
    }
  }

  /**
   * Reserve inventory for an order
   */
  async reserveInventory(
    items: CartItemWithProduct[],
    referenceId: string,
    reservationMinutes: number = 30
  ): Promise<{ success: boolean; errors: string[] }> {
    try {
      // First, validate stock availability
      const validation = await this.checkStockAvailability(items);
      if (!validation.is_valid) {
        return {
          success: false,
          errors: validation.errors,
        };
      }

      // In a production system, you would implement actual inventory reservation
      // This could involve:
      // 1. Creating reservation records in a separate table
      // 2. Temporarily reducing available stock
      // 3. Setting up cleanup jobs for expired reservations

      console.log(`Reserving inventory for reference: ${referenceId}`);
      for (const item of items) {
        console.log(`- Product ${item.product_id}: ${item.quantity} units`);
      }

      return { success: true, errors: [] };
    } catch (error) {
      console.error("Error reserving inventory:", error);
      return {
        success: false,
        errors: ["Failed to reserve inventory"],
      };
    }
  }

  /**
   * Release reserved inventory
   */
  async releaseReservedInventory(referenceId: string): Promise<boolean> {
    try {
      // In a production system, you would:
      // 1. Find reservation records by reference ID
      // 2. Restore the reserved quantities to available stock
      // 3. Delete the reservation records

      console.log(`Releasing reserved inventory for reference: ${referenceId}`);
      return true;
    } catch (error) {
      console.error("Error releasing reserved inventory:", error);
      return false;
    }
  }

  /**
   * Update inventory after successful order
   */
  async updateInventoryForOrder(orderItems: OrderItem[]): Promise<boolean> {
    return this.executeInTransaction(async (client) => {
      try {
        for (const item of orderItems) {
          if (!item.product_id) {
            continue; // Skip items without product_id
          }

          // Reduce stock quantity
          const result = await client.query(
            `UPDATE products 
             SET stock_quantity = stock_quantity - $1, 
                 updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2 AND stock_quantity >= $1
             RETURNING stock_quantity`,
            [item.quantity, item.product_id]
          );

          if (result.rows.length === 0) {
            throw new Error(
              `Failed to update inventory for product ${item.product_id}. Insufficient stock or product not found.`
            );
          }

          const newStockQuantity = result.rows[0].stock_quantity;
          console.log(
            `Updated inventory for product ${item.product_id}: -${item.quantity} (new stock: ${newStockQuantity})`
          );

          // Log inventory change for audit trail
          await this.logInventoryChange({
            product_id: item.product_id,
            quantity_change: -item.quantity,
            reason: "order_fulfillment",
            reference_id: item.order_id.toString(),
          });
        }

        return true;
      } catch (error) {
        console.error("Error updating inventory for order:", error);
        throw error;
      }
    });
  }

  /**
   * Restore inventory (for order cancellations/refunds)
   */
  async restoreInventoryForOrder(orderItems: OrderItem[]): Promise<boolean> {
    return this.executeInTransaction(async (client) => {
      try {
        for (const item of orderItems) {
          if (!item.product_id) {
            continue; // Skip items without product_id
          }

          // Increase stock quantity
          await client.query(
            `UPDATE products 
             SET stock_quantity = stock_quantity + $1, 
                 updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2`,
            [item.quantity, item.product_id]
          );

          console.log(
            `Restored inventory for product ${item.product_id}: +${item.quantity}`
          );

          // Log inventory change for audit trail
          await this.logInventoryChange({
            product_id: item.product_id,
            quantity_change: item.quantity,
            reason: "order_cancellation",
            reference_id: item.order_id.toString(),
          });
        }

        return true;
      } catch (error) {
        console.error("Error restoring inventory for order:", error);
        throw error;
      }
    });
  }

  /**
   * Get low stock products
   */
  async getLowStockProducts(threshold: number = 10): Promise<any[]> {
    try {
      const result = await this.pool.query(
        `SELECT id, name, sku, stock_quantity, price
         FROM products 
         WHERE stock_quantity <= $1 AND is_active = true
         ORDER BY stock_quantity ASC`,
        [threshold]
      );

      return result.rows;
    } catch (error) {
      console.error("Error getting low stock products:", error);
      throw new Error("Failed to retrieve low stock products");
    }
  }

  /**
   * Get out of stock products
   */
  async getOutOfStockProducts(): Promise<any[]> {
    try {
      const result = await this.pool.query(
        `SELECT id, name, sku, stock_quantity, price
         FROM products 
         WHERE stock_quantity = 0 AND is_active = true
         ORDER BY name ASC`
      );

      return result.rows;
    } catch (error) {
      console.error("Error getting out of stock products:", error);
      throw new Error("Failed to retrieve out of stock products");
    }
  }

  /**
   * Log inventory change for audit trail
   */
  private async logInventoryChange(update: InventoryUpdate): Promise<void> {
    try {
      // In a production system, you would log to an inventory_changes table
      console.log("Inventory Change Log:", {
        product_id: update.product_id,
        quantity_change: update.quantity_change,
        reason: update.reason,
        reference_id: update.reference_id,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error logging inventory change:", error);
      // Don't throw here as this is just logging
    }
  }

  /**
   * Execute operations in a database transaction
   */
  private async executeInTransaction<T>(
    operation: (client: any) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");
      const result = await operation(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Bulk update inventory
   */
  async bulkUpdateInventory(updates: InventoryUpdate[]): Promise<boolean> {
    return this.executeInTransaction(async (client) => {
      try {
        for (const update of updates) {
          await client.query(
            `UPDATE products 
             SET stock_quantity = stock_quantity + $1, 
                 updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2`,
            [update.quantity_change, update.product_id]
          );

          await this.logInventoryChange(update);
        }

        return true;
      } catch (error) {
        console.error("Error in bulk inventory update:", error);
        throw error;
      }
    });
  }
}
