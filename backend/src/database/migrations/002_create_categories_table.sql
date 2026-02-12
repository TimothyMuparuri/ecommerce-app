-- Migration: Create categories table
-- Description: Creates the categories table with hierarchical structure for product organization

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    description TEXT,
    image_url VARCHAR(500),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON categories(is_active);
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON categories(sort_order);

-- Add constraints
ALTER TABLE categories ADD CONSTRAINT chk_categories_name_length 
    CHECK (LENGTH(name) >= 1);

ALTER TABLE categories ADD CONSTRAINT chk_categories_slug_format 
    CHECK (slug ~* '^[a-z0-9-]+$');

ALTER TABLE categories ADD CONSTRAINT chk_categories_sort_order_positive 
    CHECK (sort_order >= 0);

-- Prevent self-referencing parent categories
ALTER TABLE categories ADD CONSTRAINT chk_categories_no_self_parent 
    CHECK (id != parent_id);

-- Create trigger for updated_at timestamp
CREATE TRIGGER update_categories_updated_at 
    BEFORE UPDATE ON categories 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();