-- Migration: Create orders table
-- Description: Creates the orders table for tracking customer purchases and order information

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    shipping_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    shipping_address JSONB NOT NULL,
    billing_address JSONB NOT NULL,
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) DEFAULT 'pending',
    payment_intent_id VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_payment_intent_id ON orders(payment_intent_id);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_orders_user_status ON orders(user_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at);

-- Create GIN indexes for JSONB address fields
CREATE INDEX IF NOT EXISTS idx_orders_shipping_address_gin ON orders USING GIN (shipping_address);
CREATE INDEX IF NOT EXISTS idx_orders_billing_address_gin ON orders USING GIN (billing_address);

-- Add constraints
ALTER TABLE orders ADD CONSTRAINT chk_orders_order_number_length 
    CHECK (LENGTH(order_number) >= 1);

ALTER TABLE orders ADD CONSTRAINT chk_orders_subtotal_non_negative 
    CHECK (subtotal >= 0);

ALTER TABLE orders ADD CONSTRAINT chk_orders_tax_amount_non_negative 
    CHECK (tax_amount >= 0);

ALTER TABLE orders ADD CONSTRAINT chk_orders_shipping_amount_non_negative 
    CHECK (shipping_amount >= 0);

ALTER TABLE orders ADD CONSTRAINT chk_orders_total_amount_positive 
    CHECK (total_amount > 0);

ALTER TABLE orders ADD CONSTRAINT chk_orders_status_valid 
    CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'));

ALTER TABLE orders ADD CONSTRAINT chk_orders_payment_status_valid 
    CHECK (payment_status IN ('pending', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded'));

-- Create trigger for updated_at timestamp
CREATE TRIGGER update_orders_updated_at 
    BEFORE UPDATE ON orders 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();