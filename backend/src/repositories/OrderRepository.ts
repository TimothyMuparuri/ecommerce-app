import { Pool } from "pg";
import { AbstractBaseRepository } from "./BaseRepository";

export interface Order {
  id: number;
  user_id?: number;
  order_number: string;
  status: string;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total_amount: number;
  shipping_address: any;
  billing_address: any;
  payment_method?: string;
  payment_status: string;
  payment_intent_id?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id?: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: Date;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface OrderWithUser extends Order {
  user_email?: string;
  user_first_name?: string;
  user_last_name?: string;
}

export interface CreateOrderInput {
  user_id?: number;
  order_number: string;
  status?: string;
  subtotal: number;
  tax_amount?: number;
  shipping_amount?: number;
  total_amount: number;
  shipping_address: any;
  billing_address: any;
  payment_method?: string;
  payment_status?: string;
  payment_intent_id?: string;
  notes?: string;
}

export interface UpdateOrderInput {
  status?: string;
  payment_status?: string;
  payment_intent_id?: string;
  notes?: string;
}

export interface CreateOrderItemInput {
  order_id: number;
  product_id?: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export class OrderRepository extends AbstractBaseRepository<
  Order,
  CreateOrderInput,
  UpdateOrderInput
> {
  constructor(pool: Pool) {
    super(pool, "orders");
  }

  async findById(id: number): Promise<Order | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM orders WHERE id = $1",
        [id]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding order by id:", error);
      throw new Error("Failed to find order");
    }
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM orders WHERE order_number = $1",
        [orderNumber]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding order by order number:", error);
      throw new Error("Failed to find order by order number");
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<Order[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding all orders:", error);
      throw new Error("Failed to retrieve orders");
    }
  }

  async findByUserId(
    userId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Order[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
        [userId, limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding orders by user id:", error);
      throw new Error("Failed to retrieve user orders");
    }
  }

  async findWithUser(
    limit: number = 50,
    offset: number = 0
  ): Promise<OrderWithUser[]> {
    try {
      const result = await this.pool.query(
        `SELECT o.*, u.email as user_email, u.first_name as user_first_name, u.last_name as user_last_name
         FROM orders o
         LEFT JOIN users u ON o.user_id = u.id
         ORDER BY o.created_at DESC 
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding orders with user info:", error);
      throw new Error("Failed to retrieve orders with user information");
    }
  }

  async findByStatus(
    status: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Order[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM orders WHERE status = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
        [status, limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding orders by status:", error);
      throw new Error("Failed to retrieve orders by status");
    }
  }

  async create(data: CreateOrderInput): Promise<Order> {
    try {
      const result = await this.pool.query(
        `INSERT INTO orders (user_id, order_number, status, subtotal, tax_amount, shipping_amount, total_amount, 
                           shipping_address, billing_address, payment_method, payment_status, payment_intent_id, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          data.user_id || null,
          data.order_number,
          data.status || "pending",
          data.subtotal,
          data.tax_amount || 0,
          data.shipping_amount || 0,
          data.total_amount,
          JSON.stringify(data.shipping_address),
          JSON.stringify(data.billing_address),
          data.payment_method || null,
          data.payment_status || "pending",
          data.payment_intent_id || null,
          data.notes || null,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error creating order:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("Order with this order number already exists");
      }
      throw new Error("Failed to create order");
    }
  }

  async update(id: number, data: UpdateOrderInput): Promise<Order | null> {
    try {
      const { clause, values } = this.buildUpdateClause(data);

      if (!clause) {
        return this.findById(id);
      }

      const result = await this.pool.query(
        `UPDATE orders SET ${clause}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${values.length + 1} RETURNING *`,
        [...values, id]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating order:", error);
      throw new Error("Failed to update order");
    }
  }

  async findWithItems(orderId: number): Promise<OrderWithItems | null> {
    try {
      const orderResult = await this.pool.query(
        "SELECT * FROM orders WHERE id = $1",
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        return null;
      }

      const itemsResult = await this.pool.query(
        "SELECT * FROM order_items WHERE order_id = $1 ORDER BY id",
        [orderId]
      );

      return {
        ...orderResult.rows[0],
        items: itemsResult.rows,
      };
    } catch (error) {
      console.error("Error finding order with items:", error);
      throw new Error("Failed to retrieve order with items");
    }
  }

  async addOrderItem(data: CreateOrderItemInput): Promise<OrderItem> {
    try {
      const result = await this.pool.query(
        `INSERT INTO order_items (order_id, product_id, product_name, product_sku, quantity, unit_price, total_price)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          data.order_id,
          data.product_id || null,
          data.product_name,
          data.product_sku,
          data.quantity,
          data.unit_price,
          data.total_price,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error adding order item:", error);
      throw new Error("Failed to add order item");
    }
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM order_items WHERE order_id = $1 ORDER BY id",
        [orderId]
      );
      return result.rows;
    } catch (error) {
      console.error("Error getting order items:", error);
      throw new Error("Failed to retrieve order items");
    }
  }

  async generateOrderNumber(): Promise<string> {
    try {
      const timestamp = Date.now().toString();
      const random = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0");
      return `ORD-${timestamp}-${random}`;
    } catch (error) {
      console.error("Error generating order number:", error);
      throw new Error("Failed to generate order number");
    }
  }

  async createOrderWithItems(
    orderData: CreateOrderInput,
    items: Omit<CreateOrderItemInput, "order_id">[]
  ): Promise<OrderWithItems> {
    return this.executeInTransaction(async (client) => {
      // Create the order
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, order_number, status, subtotal, tax_amount, shipping_amount, total_amount, 
                           shipping_address, billing_address, payment_method, payment_status, payment_intent_id, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          orderData.user_id || null,
          orderData.order_number,
          orderData.status || "pending",
          orderData.subtotal,
          orderData.tax_amount || 0,
          orderData.shipping_amount || 0,
          orderData.total_amount,
          JSON.stringify(orderData.shipping_address),
          JSON.stringify(orderData.billing_address),
          orderData.payment_method || null,
          orderData.payment_status || "pending",
          orderData.payment_intent_id || null,
          orderData.notes || null,
        ]
      );

      const order = orderResult.rows[0];
      const orderItems: OrderItem[] = [];

      // Create order items
      for (const item of items) {
        const itemResult = await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, product_sku, quantity, unit_price, total_price)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING *`,
          [
            order.id,
            item.product_id || null,
            item.product_name,
            item.product_sku,
            item.quantity,
            item.unit_price,
            item.total_price,
          ]
        );
        orderItems.push(itemResult.rows[0]);
      }

      return {
        ...order,
        items: orderItems,
      };
    });
  }

  async countByUserId(userId: number): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) as count FROM orders WHERE user_id = $1",
        [userId]
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error("Error counting orders by user id:", error);
      throw new Error("Failed to count user orders");
    }
  }

  async findByIdWithItems(id: number): Promise<OrderWithItems | null> {
    try {
      return this.findWithItems(id);
    } catch (error) {
      console.error("Error finding order by id with items:", error);
      throw new Error("Failed to find order with items");
    }
  }

  async getOrderStatistics(): Promise<{
    total_orders: number;
    total_revenue: number;
    pending_orders: number;
    completed_orders: number;
  }> {
    try {
      const result = await this.pool.query(`
        SELECT 
          COUNT(*) as total_orders,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders
        FROM orders
      `);

      return {
        total_orders: parseInt(result.rows[0].total_orders, 10),
        total_revenue: parseFloat(result.rows[0].total_revenue),
        pending_orders: parseInt(result.rows[0].pending_orders, 10),
        completed_orders: parseInt(result.rows[0].completed_orders, 10),
      };
    } catch (error) {
      console.error("Error getting order statistics:", error);
      throw new Error("Failed to retrieve order statistics");
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) as count FROM orders"
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error("Error counting orders:", error);
      throw new Error("Failed to count orders");
    }
  }

  async findRecent(limit: number = 10): Promise<OrderWithUser[]> {
    try {
      const result = await this.pool.query(
        `SELECT o.*, u.email as user_email, u.first_name as user_first_name, u.last_name as user_last_name
         FROM orders o
         LEFT JOIN users u ON o.user_id = u.id
         ORDER BY o.created_at DESC 
         LIMIT $1`,
        [limit]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding recent orders:", error);
      throw new Error("Failed to retrieve recent orders");
    }
  }

  async updateStatus(id: number, status: string): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [status, id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error updating order status:", error);
      throw new Error("Failed to update order status");
    }
  }

  async updateOrderPaymentIntent(
    id: number,
    paymentIntentId: string
  ): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "UPDATE orders SET payment_intent_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [paymentIntentId, id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error updating order payment intent:", error);
      throw new Error("Failed to update order payment intent");
    }
  }

  async findAllWithPagination(
    options: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
    } = {}
  ): Promise<{
    orders: OrderWithUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 20;
      const offset = (page - 1) * limit;

      let query = `
        SELECT o.*, u.email as user_email, u.first_name as user_first_name, u.last_name as user_last_name
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE 1=1
      `;
      let countQuery =
        "SELECT COUNT(*) as count FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE 1=1";
      const values: any[] = [];
      let paramIndex = 1;

      if (options.status) {
        const statusCondition = ` AND o.status = $${paramIndex}`;
        query += statusCondition;
        countQuery += statusCondition;
        values.push(options.status);
        paramIndex++;
      }

      if (options.search) {
        const searchCondition = ` AND (o.order_number LIKE $${paramIndex} OR LOWER(u.email) LIKE LOWER($${paramIndex}) OR LOWER(u.first_name) LIKE LOWER($${paramIndex}) OR LOWER(u.last_name) LIKE LOWER($${paramIndex}))`;
        query += searchCondition;
        countQuery += searchCondition;
        values.push(`%${options.search}%`);
        paramIndex++;
      }

      query += ` ORDER BY o.created_at DESC LIMIT $${paramIndex} OFFSET $${
        paramIndex + 1
      }`;
      const queryValues = [...values, limit, offset];
      const countValues = values.slice(0, paramIndex - 1);

      const [ordersResult, countResult] = await Promise.all([
        this.pool.query(query, queryValues),
        this.pool.query(countQuery, countValues),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const totalPages = Math.ceil(total / limit);

      return {
        orders: ordersResult.rows,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      console.error("Error finding all orders with pagination:", error);
      throw new Error("Failed to retrieve orders");
    }
  }
}
