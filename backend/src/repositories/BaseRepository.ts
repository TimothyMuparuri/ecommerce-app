import { Pool, PoolClient } from "pg";

export interface BaseRepository<T, CreateInput, UpdateInput> {
  findById(id: number): Promise<T | null>;
  findAll(limit?: number, offset?: number): Promise<T[]>;
  create(data: CreateInput): Promise<T>;
  update(id: number, data: UpdateInput): Promise<T | null>;
  delete(id: number): Promise<boolean>;
  count(): Promise<number>;
}

export abstract class AbstractBaseRepository<T, CreateInput, UpdateInput>
  implements BaseRepository<T, CreateInput, UpdateInput>
{
  protected pool: Pool;
  protected tableName: string;

  constructor(pool: Pool, tableName: string) {
    this.pool = pool;
    this.tableName = tableName;
  }

  abstract findById(id: number): Promise<T | null>;
  abstract findAll(limit?: number, offset?: number): Promise<T[]>;
  abstract create(data: CreateInput): Promise<T>;
  abstract update(id: number, data: UpdateInput): Promise<T | null>;

  async delete(id: number): Promise<boolean> {
    try {
      const result = await this.pool.query(
        `DELETE FROM ${this.tableName} WHERE id = $1`,
        [id]
      );
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      console.error(`Error deleting from ${this.tableName}:`, error);
      throw new Error(`Failed to delete record from ${this.tableName}`);
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.pool.query(
        `SELECT COUNT(*) FROM ${this.tableName}`
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error(`Error counting records in ${this.tableName}:`, error);
      throw new Error(`Failed to count records in ${this.tableName}`);
    }
  }

  protected async executeInTransaction<R>(
    callback: (client: PoolClient) => Promise<R>
  ): Promise<R> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  protected buildWhereClause(filters: Record<string, any>): {
    clause: string;
    values: any[];
  } {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    return {
      clause: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
      values,
    };
  }

  protected buildUpdateClause(data: Record<string, any>): {
    clause: string;
    values: any[];
  } {
    const setParts: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && key !== "id") {
        setParts.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    return {
      clause: setParts.join(", "),
      values,
    };
  }
}
