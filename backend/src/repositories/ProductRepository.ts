import { Pool } from "pg";
import { AbstractBaseRepository } from "./BaseRepository";

export interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string;
  specifications?: any;
  price: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku: string;
  stock_quantity: number;
  images?: any;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ProductWithCategory extends Product {
  category_name?: string;
  category_slug?: string;
}

export interface CreateProductInput {
  name: string;
  slug: string;
  description?: string;
  specifications?: any;
  price: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku: string;
  stock_quantity?: number;
  images?: any;
  is_active?: boolean;
}

export interface UpdateProductInput {
  name?: string;
  slug?: string;
  description?: string;
  specifications?: any;
  price?: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku?: string;
  stock_quantity?: number;
  images?: any;
  is_active?: boolean;
}

export interface ProductFilters {
  category_id?: number;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  is_active?: boolean;
  search?: string;
}

export interface ProductSortOptions {
  field: "name" | "price" | "created_at" | "stock_quantity";
  direction: "ASC" | "DESC";
}

export class ProductRepository extends AbstractBaseRepository<
  Product,
  CreateProductInput,
  UpdateProductInput
> {
  constructor(pool: Pool) {
    super(pool, "products");
  }

  async findById(id: number): Promise<Product | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products WHERE id = $1",
        [id]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding product by id:", error);
      throw new Error("Failed to find product");
    }
  }

  async findBySlug(slug: string): Promise<Product | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products WHERE slug = $1",
        [slug]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding product by slug:", error);
      throw new Error("Failed to find product by slug");
    }
  }

  async findBySku(sku: string): Promise<Product | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products WHERE sku = $1",
        [sku]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding product by SKU:", error);
      throw new Error("Failed to find product by SKU");
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<Product[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding all products:", error);
      throw new Error("Failed to retrieve products");
    }
  }

  async findWithFilters(
    filters: ProductFilters,
    sort: ProductSortOptions = { field: "created_at", direction: "DESC" },
    limit: number = 50,
    offset: number = 0
  ): Promise<ProductWithCategory[]> {
    try {
      let query = `
        SELECT p.*, c.name as category_name, c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE 1=1
      `;

      const values: any[] = [];
      let paramIndex = 1;

      // Apply filters
      if (filters.category_id) {
        query += ` AND p.category_id = $${paramIndex}`;
        values.push(filters.category_id);
        paramIndex++;
      }

      if (filters.brand) {
        query += ` AND LOWER(p.brand) = LOWER($${paramIndex})`;
        values.push(filters.brand);
        paramIndex++;
      }

      if (filters.min_price !== undefined) {
        query += ` AND p.price >= $${paramIndex}`;
        values.push(filters.min_price);
        paramIndex++;
      }

      if (filters.max_price !== undefined) {
        query += ` AND p.price <= $${paramIndex}`;
        values.push(filters.max_price);
        paramIndex++;
      }

      if (filters.in_stock) {
        query += ` AND p.stock_quantity > 0`;
      }

      if (filters.is_active !== undefined) {
        query += ` AND p.is_active = $${paramIndex}`;
        values.push(filters.is_active);
        paramIndex++;
      }

      if (filters.search) {
        query += ` AND (
          LOWER(p.name) LIKE LOWER($${paramIndex}) OR 
          LOWER(p.description) LIKE LOWER($${paramIndex}) OR 
          LOWER(p.brand) LIKE LOWER($${paramIndex}) OR 
          LOWER(p.model) LIKE LOWER($${paramIndex})
        )`;
        values.push(`%${filters.search}%`);
        paramIndex++;
      }

      // Apply sorting
      query += ` ORDER BY p.${sort.field} ${sort.direction}`;

      // Apply pagination
      query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(limit, offset);

      const result = await this.pool.query(query, values);
      return result.rows;
    } catch (error) {
      console.error("Error finding products with filters:", error);
      throw new Error("Failed to retrieve filtered products");
    }
  }

  async findByCategoryId(
    categoryId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<Product[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products WHERE category_id = $1 AND is_active = true ORDER BY name ASC LIMIT $2 OFFSET $3",
        [categoryId, limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding products by category:", error);
      throw new Error("Failed to retrieve products by category");
    }
  }

  async searchProducts(
    query: string,
    limit: number = 20
  ): Promise<ProductWithCategory[]> {
    try {
      const searchQuery = `%${query.toLowerCase()}%`;
      const result = await this.pool.query(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.is_active = true AND (
           LOWER(p.name) LIKE $1 OR 
           LOWER(p.description) LIKE $1 OR 
           LOWER(p.brand) LIKE $1 OR 
           LOWER(p.model) LIKE $1 OR
           LOWER(p.sku) LIKE $1
         )
         ORDER BY 
           CASE 
             WHEN LOWER(p.name) LIKE $1 THEN 1
             WHEN LOWER(p.brand) LIKE $1 THEN 2
             WHEN LOWER(p.model) LIKE $1 THEN 3
             ELSE 4
           END,
           p.name ASC
         LIMIT $2`,
        [searchQuery, limit]
      );
      return result.rows;
    } catch (error) {
      console.error("Error searching products:", error);
      throw new Error("Failed to search products");
    }
  }

  async create(data: CreateProductInput): Promise<Product> {
    try {
      const result = await this.pool.query(
        `INSERT INTO products (name, slug, description, specifications, price, category_id, brand, model, sku, stock_quantity, images, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          data.name,
          data.slug,
          data.description || null,
          data.specifications ? JSON.stringify(data.specifications) : null,
          data.price,
          data.category_id || null,
          data.brand || null,
          data.model || null,
          data.sku,
          data.stock_quantity || 0,
          data.images ? JSON.stringify(data.images) : null,
          data.is_active !== undefined ? data.is_active : true,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error creating product:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        if (error.message.includes("slug")) {
          throw new Error("Product with this slug already exists");
        }
        if (error.message.includes("sku")) {
          throw new Error("Product with this SKU already exists");
        }
      }
      throw new Error("Failed to create product");
    }
  }

  async update(id: number, data: UpdateProductInput): Promise<Product | null> {
    try {
      const updateData = { ...data };

      // Handle JSON fields
      if (updateData.specifications) {
        updateData.specifications = JSON.stringify(updateData.specifications);
      }
      if (updateData.images) {
        updateData.images = JSON.stringify(updateData.images);
      }

      const { clause, values } = this.buildUpdateClause(updateData);

      if (!clause) {
        return this.findById(id);
      }

      const result = await this.pool.query(
        `UPDATE products SET ${clause}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${values.length + 1} RETURNING *`,
        [...values, id]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating product:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        if (error.message.includes("slug")) {
          throw new Error("Product with this slug already exists");
        }
        if (error.message.includes("sku")) {
          throw new Error("Product with this SKU already exists");
        }
      }
      throw new Error("Failed to update product");
    }
  }

  async updateStock(id: number, quantity: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [quantity, id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error updating product stock:", error);
      throw new Error("Failed to update product stock");
    }
  }

  async decrementStock(id: number, quantity: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND stock_quantity >= $1",
        [quantity, id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error decrementing product stock:", error);
      throw new Error("Failed to decrement product stock");
    }
  }

  async findLowStock(threshold: number = 10): Promise<Product[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM products WHERE stock_quantity <= $1 AND is_active = true ORDER BY stock_quantity ASC",
        [threshold]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding low stock products:", error);
      throw new Error("Failed to retrieve low stock products");
    }
  }

  async getBrands(): Promise<string[]> {
    try {
      const result = await this.pool.query(
        "SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND is_active = true ORDER BY brand ASC"
      );
      return result.rows.map((row) => row.brand);
    } catch (error) {
      console.error("Error getting product brands:", error);
      throw new Error("Failed to retrieve product brands");
    }
  }

  async getPriceRange(): Promise<{ min: number; max: number }> {
    try {
      const result = await this.pool.query(
        "SELECT MIN(price) as min_price, MAX(price) as max_price FROM products WHERE is_active = true"
      );
      return {
        min: parseFloat(result.rows[0].min_price) || 0,
        max: parseFloat(result.rows[0].max_price) || 0,
      };
    } catch (error) {
      console.error("Error getting price range:", error);
      throw new Error("Failed to retrieve price range");
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) as count FROM products"
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error("Error counting products:", error);
      throw new Error("Failed to count products");
    }
  }
}
