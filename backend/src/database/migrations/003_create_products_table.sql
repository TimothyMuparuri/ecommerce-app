-- Migration: Create products table
-- Description: Creates the products table with detailed product information and inventory tracking

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    specifications JSONB,
    price DECIMAL(10,2) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    sku VARCHAR(50) UNIQUE NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    images JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_stock_quantity ON products(stock_quantity);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at);

-- Create GIN index for JSONB columns for efficient querying
CREATE INDEX IF NOT EXISTS idx_products_specifications_gin ON products USING GIN (specifications);
CREATE INDEX IF NOT EXISTS idx_products_images_gin ON products USING GIN (images);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_brand_active ON products(brand, is_active);

-- Add constraints
ALTER TABLE products ADD CONSTRAINT chk_products_name_length 
    CHECK (LENGTH(name) >= 1);

ALTER TABLE products ADD CONSTRAINT chk_products_slug_format 
    CHECK (slug ~* '^[a-z0-9-]+$');

ALTER TABLE products ADD CONSTRAINT chk_products_price_positive 
    CHECK (price >= 0);

ALTER TABLE products ADD CONSTRAINT chk_products_stock_quantity_non_negative 
    CHECK (stock_quantity >= 0);

ALTER TABLE products ADD CONSTRAINT chk_products_sku_length 
    CHECK (LENGTH(sku) >= 1);

-- Create trigger for updated_at timestamp
CREATE TRIGGER update_products_updated_at 
    BEFORE UPDATE ON products 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();