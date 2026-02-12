// User types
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

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
}

// Category types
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

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  parent_id?: number;
  description?: string;
  image_url?: string;
  sort_order?: number;
}

// Product types
export interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string;
  specifications?: Record<string, any>;
  price: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku: string;
  stock_quantity: number;
  images?: ProductImage[] | string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ProductImage {
  filename: string;
  originalName: string;
  url: string;
  size: number;
  mimetype: string;
  alt?: string;
  is_primary?: boolean;
}

export interface ProductWithCategory extends Product {
  category_name?: string;
  category_slug?: string;
}

export interface CreateProductRequest {
  name: string;
  slug: string;
  description?: string;
  specifications?: Record<string, any>;
  price: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku: string;
  stock_quantity?: number;
  images?: ProductImage[];
}

export interface UpdateProductRequest {
  name?: string;
  slug?: string;
  description?: string;
  specifications?: Record<string, any>;
  price?: number;
  category_id?: number;
  brand?: string;
  model?: string;
  sku?: string;
  stock_quantity?: number;
  images?: ProductImage[];
  is_active?: boolean;
}

export interface ProductFilters {
  category_id?: number;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  search?: string;
}

export interface ProductVariant {
  id?: string;
  name: string;
  options: ProductVariantOption[];
  price_modifier?: number;
  stock_quantity?: number;
}

export interface ProductVariantOption {
  name: string;
  value: string;
  price_modifier?: number;
  stock_modifier?: number;
}

export interface ProductSpecification {
  category: string;
  name: string;
  value: string;
  unit?: string;
  is_variant?: boolean;
}

// Order types
export interface Order {
  id: number;
  user_id?: number;
  order_number: string;
  status: string;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total_amount: number;
  shipping_address: Address;
  billing_address: Address;
  payment_method?: string;
  payment_status: string;
  payment_intent_id?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id?: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: Date;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface CreateOrderRequest {
  shipping_address: Address;
  billing_address: Address;
  payment_method?: string;
  notes?: string;
}

// Checkout types
export interface CheckoutStep {
  step: "shipping" | "billing" | "payment" | "review";
  completed: boolean;
  data?: any;
}

export interface CheckoutSession {
  id: string;
  user_id: number;
  steps: CheckoutStep[];
  shipping_address?: Address;
  billing_address?: Address;
  payment_method?: string;
  cart_snapshot: CartSummary;
  totals: CheckoutTotals;
  created_at: Date;
  expires_at: Date;
}

export interface CheckoutTotals {
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount?: number;
  total_amount: number;
}

export interface CheckoutValidation {
  is_valid: boolean;
  errors: string[];
  warnings: string[];
  cart_items: CartItemWithProduct[];
  totals: CheckoutTotals;
}

export interface ShippingAddressRequest {
  first_name: string;
  last_name: string;
  company?: string;
  street: string;
  street2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  phone?: string;
}

export interface BillingAddressRequest extends ShippingAddressRequest {
  same_as_shipping?: boolean;
}

export interface CheckoutFormData {
  shipping_address: ShippingAddressRequest;
  billing_address: BillingAddressRequest;
  payment_method?: string;
  notes?: string;
}

// Cart types
export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  created_at: Date;
  updated_at: Date;
}

export interface CartItemWithProduct extends CartItem {
  product_name: string;
  product_slug: string;
  product_price: number;
  product_image?: string;
  product_stock: number;
  product_is_active: boolean;
  line_total: number;
}

export interface CartSummary {
  items: CartItemWithProduct[];
  subtotal: number;
  item_count: number;
  total_quantity: number;
}

export interface AddToCartRequest {
  product_id: number;
  quantity: number;
}

// Address type
export interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
