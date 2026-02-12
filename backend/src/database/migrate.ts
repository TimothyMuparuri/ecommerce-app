import fs from "fs";
import path from "path";
import pool from "../config/database";

interface Migration {
  filename: string;
  sql: string;
}

async function createMigrationsTable(): Promise<void> {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await pool.query(createTableQuery);
    console.log("Migrations table created or already exists");
  } catch (error) {
    console.error("Error creating migrations table:", error);
    throw error;
  }
}

async function getExecutedMigrations(): Promise<string[]> {
  try {
    const result = await pool.query(
      "SELECT filename FROM migrations ORDER BY id"
    );
    return result.rows.map((row) => row.filename);
  } catch (error) {
    console.error("Error fetching executed migrations:", error);
    throw error;
  }
}

async function markMigrationAsExecuted(filename: string): Promise<void> {
  try {
    await pool.query("INSERT INTO migrations (filename) VALUES ($1)", [
      filename,
    ]);
    console.log(`Migration ${filename} marked as executed`);
  } catch (error) {
    console.error(`Error marking migration ${filename} as executed:`, error);
    throw error;
  }
}

async function loadMigrations(): Promise<Migration[]> {
  const migrationsDir = path.join(__dirname, "migrations");

  try {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    const migrations: Migration[] = [];

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, "utf8");
      migrations.push({ filename: file, sql });
    }

    return migrations;
  } catch (error) {
    console.error("Error loading migration files:", error);
    throw error;
  }
}

async function executeMigration(migration: Migration): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Execute the migration SQL
    await client.query(migration.sql);

    // Mark as executed
    await client.query("INSERT INTO migrations (filename) VALUES ($1)", [
      migration.filename,
    ]);

    await client.query("COMMIT");
    console.log(`✓ Executed migration: ${migration.filename}`);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(
      `✗ Failed to execute migration ${migration.filename}:`,
      error
    );
    throw error;
  } finally {
    client.release();
  }
}

async function runMigrations(): Promise<void> {
  try {
    console.log("Starting database migrations...");

    // Create migrations tracking table
    await createMigrationsTable();

    // Load all migration files
    const migrations = await loadMigrations();
    console.log(`Found ${migrations.length} migration files`);

    // Get already executed migrations
    const executedMigrations = await getExecutedMigrations();
    console.log(`${executedMigrations.length} migrations already executed`);

    // Filter out already executed migrations
    const pendingMigrations = migrations.filter(
      (migration) => !executedMigrations.includes(migration.filename)
    );

    if (pendingMigrations.length === 0) {
      console.log("No pending migrations to execute");
      return;
    }

    console.log(`Executing ${pendingMigrations.length} pending migrations...`);

    // Execute pending migrations
    for (const migration of pendingMigrations) {
      await executeMigration(migration);
    }

    console.log("All migrations completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log("Migration process completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration process failed:", error);
      process.exit(1);
    });
}

export { runMigrations };
