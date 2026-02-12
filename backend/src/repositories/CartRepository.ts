import { Pool } from "pg";
import { AbstractBaseRepository } from "./BaseRepository";

export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  created_at: Date;
  updated_at: Date;
}

export interface CartItemWithProduct extends CartItem {
  product_name: string;
  product_slug: string;
  product_price: number;
  product_image?: string;
  product_stock: number;
  product_is_active: boolean;
  line_total: number;
}

export interface CartSummary {
  items: CartItemWithProduct[];
  subtotal: number;
  item_count: number;
  total_quantity: number;
}

export interface CreateCartItemInput {
  user_id: number;
  product_id: number;
  quantity: number;
}

export interface UpdateCartItemInput {
  quantity?: number;
}

export class CartRepository extends AbstractBaseRepository<
  CartItem,
  CreateCartItemInput,
  UpdateCartItemInput
> {
  constructor(pool: Pool) {
    super(pool, "cart_items");
  }

  async findById(id: number): Promise<CartItem | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM cart_items WHERE id = $1",
        [id]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding cart item by id:", error);
      throw new Error("Failed to find cart item");
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<CartItem[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM cart_items ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding all cart items:", error);
      throw new Error("Failed to retrieve cart items");
    }
  }

  async findByUserId(userId: number): Promise<CartItem[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM cart_items WHERE user_id = $1 ORDER BY created_at DESC",
        [userId]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding cart items by user id:", error);
      throw new Error("Failed to retrieve user cart items");
    }
  }

  async findByUserAndProduct(
    userId: number,
    productId: number
  ): Promise<CartItem | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM cart_items WHERE user_id = $1 AND product_id = $2",
        [userId, productId]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding cart item by user and product:", error);
      throw new Error("Failed to find cart item");
    }
  }

  async getCartWithProducts(userId: number): Promise<CartItemWithProduct[]> {
    try {
      const result = await this.pool.query(
        `SELECT 
           ci.*,
           p.name as product_name,
           p.slug as product_slug,
           p.price as product_price,
           p.stock_quantity as product_stock,
           p.is_active as product_is_active,
           (ci.quantity * p.price) as line_total,
           CASE 
             WHEN p.images IS NOT NULL AND jsonb_array_length(p.images) > 0 
             THEN p.images->0 
             ELSE NULL 
           END as product_image
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.user_id = $1
         ORDER BY ci.created_at DESC`,
        [userId]
      );
      return result.rows;
    } catch (error) {
      console.error("Error getting cart with products:", error);
      throw new Error("Failed to retrieve cart with product details");
    }
  }

  async getCartSummary(userId: number): Promise<CartSummary> {
    try {
      const items = await this.getCartWithProducts(userId);

      // Postgres numerics often come back as strings; be defensive and coerce to numbers
      const subtotal = items.reduce((sum, item) => {
        const lineTotal = Number((item as any).line_total) || 0;
        return sum + lineTotal;
      }, 0);

      const itemCount = items.length;

      const totalQuantity = items.reduce((sum, item) => {
        const qty = Number((item as any).quantity) || 0;
        return sum + qty;
      }, 0);

      return {
        items,
        subtotal,
        item_count: itemCount,
        total_quantity: totalQuantity,
      };
    } catch (error) {
      console.error("Error getting cart summary:", error);
      throw new Error("Failed to retrieve cart summary");
    }
  }

  async create(data: CreateCartItemInput): Promise<CartItem> {
    try {
      const result = await this.pool.query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [data.user_id, data.product_id, data.quantity]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error creating cart item:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("Product already exists in cart");
      }
      throw new Error("Failed to add item to cart");
    }
  }

  async update(
    id: number,
    data: UpdateCartItemInput
  ): Promise<CartItem | null> {
    try {
      const { clause, values } = this.buildUpdateClause(data);

      if (!clause) {
        return this.findById(id);
      }

      const result = await this.pool.query(
        `UPDATE cart_items SET ${clause}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${values.length + 1} RETURNING *`,
        [...values, id]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating cart item:", error);
      throw new Error("Failed to update cart item");
    }
  }

  async addOrUpdateItem(
    userId: number,
    productId: number,
    quantity: number
  ): Promise<CartItem> {
    try {
      return this.executeInTransaction(async (client) => {
        // Check if item already exists in cart
        const existingResult = await client.query(
          "SELECT * FROM cart_items WHERE user_id = $1 AND product_id = $2",
          [userId, productId]
        );

        if (existingResult.rows.length > 0) {
          // Update existing item
          const existingItem = existingResult.rows[0];
          const newQuantity = existingItem.quantity + quantity;

          const updateResult = await client.query(
            "UPDATE cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *",
            [newQuantity, existingItem.id]
          );
          return updateResult.rows[0];
        } else {
          // Create new item
          const createResult = await client.query(
            "INSERT INTO cart_items (user_id, product_id, quantity) VALUES ($1, $2, $3) RETURNING *",
            [userId, productId, quantity]
          );
          return createResult.rows[0];
        }
      });
    } catch (error) {
      console.error("Error adding or updating cart item:", error);
      throw new Error("Failed to add or update cart item");
    }
  }

  async updateQuantity(
    userId: number,
    productId: number,
    quantity: number
  ): Promise<CartItem | null> {
    try {
      if (quantity <= 0) {
        await this.removeItem(userId, productId);
        return null;
      }

      const result = await this.pool.query(
        `UPDATE cart_items 
         SET quantity = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $2 AND product_id = $3 
         RETURNING *`,
        [quantity, userId, productId]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating cart item quantity:", error);
      throw new Error("Failed to update cart item quantity");
    }
  }

  async removeItem(userId: number, productId: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2",
        [userId, productId]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error removing cart item:", error);
      throw new Error("Failed to remove cart item");
    }
  }

  async clearCart(userId: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "DELETE FROM cart_items WHERE user_id = $1",
        [userId]
      );
      return result.rowCount !== null && result.rowCount >= 0;
    } catch (error) {
      console.error("Error clearing cart:", error);
      throw new Error("Failed to clear cart");
    }
  }

  async getCartItemCount(userId: number): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COALESCE(SUM(quantity), 0) as total_items FROM cart_items WHERE user_id = $1",
        [userId]
      );
      return parseInt(result.rows[0].total_items, 10);
    } catch (error) {
      console.error("Error getting cart item count:", error);
      throw new Error("Failed to get cart item count");
    }
  }

  async validateCartItems(userId: number): Promise<{
    valid_items: CartItemWithProduct[];
    invalid_items: CartItemWithProduct[];
  }> {
    try {
      const items = await this.getCartWithProducts(userId);

      const validItems: CartItemWithProduct[] = [];
      const invalidItems: CartItemWithProduct[] = [];

      for (const item of items) {
        if (item.product_is_active && item.product_stock >= item.quantity) {
          validItems.push(item);
        } else {
          invalidItems.push(item);
        }
      }

      return {
        valid_items: validItems,
        invalid_items: invalidItems,
      };
    } catch (error) {
      console.error("Error validating cart items:", error);
      throw new Error("Failed to validate cart items");
    }
  }

  async removeInvalidItems(userId: number): Promise<number> {
    try {
      const result = await this.pool.query(
        `DELETE FROM cart_items 
         WHERE user_id = $1 
         AND product_id IN (
           SELECT p.id FROM products p 
           WHERE p.is_active = false OR p.stock_quantity = 0
         )`,
        [userId]
      );
      return result.rowCount || 0;
    } catch (error) {
      console.error("Error removing invalid cart items:", error);
      throw new Error("Failed to remove invalid cart items");
    }
  }
}
