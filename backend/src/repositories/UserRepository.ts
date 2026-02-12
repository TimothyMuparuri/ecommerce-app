import { Pool } from "pg";
import { AbstractBaseRepository } from "./BaseRepository";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  created_at: Date;
  updated_at: Date;
  is_admin: boolean;
}

export interface CreateUserInput {
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_admin?: boolean;
}

export interface UpdateUserInput {
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  is_admin?: boolean;
}

export class UserRepository extends AbstractBaseRepository<
  User,
  CreateUserInput,
  UpdateUserInput
> {
  constructor(pool: Pool) {
    super(pool, "users");
  }

  async findById(id: number): Promise<User | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM users WHERE id = $1",
        [id]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding user by id:", error);
      throw new Error("Failed to find user");
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error finding user by email:", error);
      throw new Error("Failed to find user by email");
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<User[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding all users:", error);
      throw new Error("Failed to retrieve users");
    }
  }

  async create(data: CreateUserInput): Promise<User> {
    try {
      const result = await this.pool.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, phone, is_admin)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          data.email,
          data.password_hash,
          data.first_name,
          data.last_name,
          data.phone || null,
          data.is_admin || false,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error("Error creating user:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("User with this email already exists");
      }
      throw new Error("Failed to create user");
    }
  }

  async update(id: number, data: UpdateUserInput): Promise<User | null> {
    try {
      const { clause, values } = this.buildUpdateClause(data);

      if (!clause) {
        return this.findById(id);
      }

      const result = await this.pool.query(
        `UPDATE users SET ${clause}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${values.length + 1} RETURNING *`,
        [...values, id]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error("Error updating user:", error);
      if (error instanceof Error && error.message.includes("duplicate key")) {
        throw new Error("User with this email already exists");
      }
      throw new Error("Failed to update user");
    }
  }

  async findAdmins(): Promise<User[]> {
    try {
      const result = await this.pool.query(
        "SELECT * FROM users WHERE is_admin = true ORDER BY created_at DESC"
      );
      return result.rows;
    } catch (error) {
      console.error("Error finding admin users:", error);
      throw new Error("Failed to retrieve admin users");
    }
  }

  async updatePassword(id: number, passwordHash: string): Promise<boolean> {
    try {
      const result = await this.pool.query(
        "UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [passwordHash, id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error("Error updating user password:", error);
      throw new Error("Failed to update password");
    }
  }

  async searchUsers(query: string, limit: number = 20): Promise<User[]> {
    try {
      const searchQuery = `%${query.toLowerCase()}%`;
      const result = await this.pool.query(
        `SELECT * FROM users 
         WHERE LOWER(first_name) LIKE $1 
            OR LOWER(last_name) LIKE $1 
            OR LOWER(email) LIKE $1
         ORDER BY created_at DESC 
         LIMIT $2`,
        [searchQuery, limit]
      );
      return result.rows;
    } catch (error) {
      console.error("Error searching users:", error);
      throw new Error("Failed to search users");
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.pool.query(
        "SELECT COUNT(*) as count FROM users"
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error("Error counting users:", error);
      throw new Error("Failed to count users");
    }
  }

  async findAllWithPagination(
    options: { page?: number; limit?: number; search?: string } = {}
  ): Promise<{
    users: User[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 20;
      const offset = (page - 1) * limit;

      let query = "SELECT * FROM users";
      let countQuery = "SELECT COUNT(*) as count FROM users";
      const values: any[] = [];
      let paramIndex = 1;

      if (options.search) {
        const searchCondition = ` WHERE LOWER(first_name) LIKE $${paramIndex} OR LOWER(last_name) LIKE $${paramIndex} OR LOWER(email) LIKE $${paramIndex}`;
        query += searchCondition;
        countQuery += searchCondition;
        values.push(`%${options.search.toLowerCase()}%`);
        paramIndex++;
      }

      query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${
        paramIndex + 1
      }`;
      values.push(limit, offset);

      const [usersResult, countResult] = await Promise.all([
        this.pool.query(query, values),
        this.pool.query(countQuery, options.search ? [values[0]] : []),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const totalPages = Math.ceil(total / limit);

      return {
        users: usersResult.rows,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      console.error("Error finding all users with pagination:", error);
      throw new Error("Failed to retrieve users");
    }
  }
}
