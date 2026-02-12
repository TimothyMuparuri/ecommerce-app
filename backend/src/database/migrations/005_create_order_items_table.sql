-- Migration: Create order_items table
-- Description: Creates the order_items table for tracking individual products within orders

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name VARCHAR(255) NOT NULL, -- Store product name at time of order
    product_sku VARCHAR(50) NOT NULL,   -- Store SKU at time of order
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_sku ON order_items(product_sku);
CREATE INDEX IF NOT EXISTS idx_order_items_created_at ON order_items(created_at);

-- Add constraints
ALTER TABLE order_items ADD CONSTRAINT chk_order_items_quantity_positive 
    CHECK (quantity > 0);

ALTER TABLE order_items ADD CONSTRAINT chk_order_items_unit_price_non_negative 
    CHECK (unit_price >= 0);

ALTER TABLE order_items ADD CONSTRAINT chk_order_items_total_price_non_negative 
    CHECK (total_price >= 0);

ALTER TABLE order_items ADD CONSTRAINT chk_order_items_product_name_length 
    CHECK (LENGTH(product_name) >= 1);

ALTER TABLE order_items ADD CONSTRAINT chk_order_items_product_sku_length 
    CHECK (LENGTH(product_sku) >= 1);

-- Ensure total_price matches quantity * unit_price
ALTER TABLE order_items ADD CONSTRAINT chk_order_items_total_calculation 
    CHECK (ABS(total_price - (quantity * unit_price)) < 0.01);