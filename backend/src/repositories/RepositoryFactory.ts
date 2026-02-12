import { Pool } from "pg";
import { UserRepository } from "./UserRepository";
import { CategoryRepository } from "./CategoryRepository";
import { ProductRepository } from "./ProductRepository";
import { OrderRepository } from "./OrderRepository";
import { CartRepository } from "./CartRepository";

export class RepositoryFactory {
  private pool: Pool;
  private userRepository?: UserRepository;
  private categoryRepository?: CategoryRepository;
  private productRepository?: ProductRepository;
  private orderRepository?: OrderRepository;
  private cartRepository?: CartRepository;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  getUserRepository(): UserRepository {
    if (!this.userRepository) {
      this.userRepository = new UserRepository(this.pool);
    }
    return this.userRepository;
  }

  getCategoryRepository(): CategoryRepository {
    if (!this.categoryRepository) {
      this.categoryRepository = new CategoryRepository(this.pool);
    }
    return this.categoryRepository;
  }

  getProductRepository(): ProductRepository {
    if (!this.productRepository) {
      this.productRepository = new ProductRepository(this.pool);
    }
    return this.productRepository;
  }

  getOrderRepository(): OrderRepository {
    if (!this.orderRepository) {
      this.orderRepository = new OrderRepository(this.pool);
    }
    return this.orderRepository;
  }

  getCartRepository(): CartRepository {
    if (!this.cartRepository) {
      this.cartRepository = new CartRepository(this.pool);
    }
    return this.cartRepository;
  }

  async testConnection(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      await client.query("SELECT 1");
      client.release();
      return true;
    } catch (error) {
      console.error("Database connection test failed:", error);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
