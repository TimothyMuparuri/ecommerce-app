import { Pool } from "pg";
import { AbstractBaseRepository } from "./BaseRepository";

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id?: number;
  description?: string;
  image_url?: string;
  sort_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  parent_id?: number;
  description?: string;
  image_url?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  parent_id?: number;
  description?: string;
  image_url?: string;
  sort_order?: number;
  is_active?: boolean;
}

export class CategoryRepository extends AbstractBaseRepository<
  Category,
  CreateCategoryInput,
  UpdateCategoryInput
> {
  constructor(pool: Pool) {
    super(pool, "categories");
  }

  async findById(id: number): Promise<Category | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories WHERE id = $1",
        [id]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding category by id:", error);
      throw new Error("Failed to find category");
    }
  }

  async findBySlug(slug: string): Promise<Category | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories WHERE slug = $1",
        [slug]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding category by slug:", error);
      throw new Error("Failed to find category by slug");
    }
  }

  async findAll(limit: number = 100, offset: number = 0): Promise<Category[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories ORDER BY sort_order ASC, name ASC LIMIT $1 OFFSET $2",
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding all categories:", error);
      throw new Error("Failed to retrieve categories");
    }
  }

  async findActive(): Promise<Category[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories WHERE is_active = true ORDER BY sort_order ASC, name ASC"
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding active categories:", error);
      throw new Error("Failed to retrieve active categories");
    }
  }

  async findRootCategories(): Promise<Category[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories WHERE parent_id IS NULL AND is_active = true ORDER BY sort_order ASC, name ASC"
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding root categories:", error);
      throw new Error("Failed to retrieve root categories");
    }
  }

  async findByParentId(parentId: number): Promise<Category[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM categories WHERE parent_id = $1 AND is_active = true ORDER BY sort_order ASC, name ASC",
        [parentId]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding categories by parent id:", error);
      throw new Error("Failed to retrieve child categories");
    }
  }

  async findCategoryHierarchy(): Promise<CategoryWithChildren[]> {
    try {
      // Get all active categories
      const allCategories = await this.findActive();

      // Build hierarchy
      const categoryMap = new Map<number, CategoryWithChildren>();
      const rootCategories: CategoryWithChildren[] = [];

      // First pass: create map of all categories
      allCategories.forEach((category) => {
        categoryMap.set(category.id, { ...category, children: [] });
      });

      // Second pass: build hierarchy
      allCategories.forEach((category) => {
        const categoryWithChildren = categoryMap.get(category.id)!;

        if (category.parent_id) {
          const parent = categoryMap.get(category.parent_id);
          if (parent) {
            parent.children!.push(categoryWithChildren);
          }
        } else {
          rootCategories.push(categoryWithChildren);
        }
      });

      return rootCategories;
    } catch (error) {
      console.error("Error building category hierarchy:", error);
      throw new Error("Failed to build category hierarchy");
    }
  }

  async create(data: CreateCategoryInput): Promise<Category> {
    try {
      const result = await this.pool.query(
        `INSERT INTO categories (name, slug, parent_id, description, image_url, sort_order, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          data.name,
          data.slug,
          data.parent_id || null,
          data.description || null,
          data.image_url || null,
          data.sort_order || 0,
          data.is_active !== undefined ? data.is_active : true,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error creating category:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("Category with this slug already exists");
      }
      throw new Error("Failed to create category");
    }
  }

  async update(
    id: number,
    data: UpdateCategoryInput
  ): Promise<Category | null> {
    try {
      const { clause, values } = this.buildUpdateClause(data);

      if (!clause) {
        return this.findById(id);
      }

      const result = await this.pool.query(
        `UPDATE categories SET ${clause}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${values.length + 1} RETURNING *`,
        [...values, id]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating category:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("Category with this slug already exists");
      }
      throw new Error("Failed to update category");
    }
  }

  async getCategoryPath(categoryId: number): Promise<Category[]> {
    try {
      const result = await this.pool.query(
        `WITH RECURSIVE category_path AS (
          SELECT id, name, slug, parent_id, 0 as level
          FROM categories 
          WHERE id = $1
          
          UNION ALL
          
          SELECT c.id, c.name, c.slug, c.parent_id, cp.level + 1
          FROM categories c
          INNER JOIN category_path cp ON c.id = cp.parent_id
        )
        SELECT * FROM category_path ORDER BY level DESC`,
        [categoryId]
      );
      return result.rows;
    } catch (error) {
      console.error("Error getting category path:", error);
      throw new Error("Failed to get category path");
    }
  }

  async hasChildren(categoryId: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) FROM categories WHERE parent_id = $1",
        [categoryId]
      );
      return parseInt(result.rows[0].count, 10) > 0;
    } catch (error) {
      console.error("Error checking if category has children:", error);
      throw new Error("Failed to check category children");
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) as count FROM categories"
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error("Error counting categories:", error);
      throw new Error("Failed to count categories");
    }
  }
}
