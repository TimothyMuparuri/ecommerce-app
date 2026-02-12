// User types
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  created_at: string;
  updated_at: string;
  is_admin: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
}

// Product types
export interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string;
  specifications?: Record<string, any>;
  price: number;
  category_id: number;
  brand?: string;
  model?: string;
  sku: string;
  stock_quantity: number;
  images?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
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
}

// Cart types
export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  created_at: string;
  updated_at: string;
  product_name: string;
  product_slug: string;
  product_price: number;
  product_image?: string;
  product_stock: number;
  product_is_active: boolean;
  line_total: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  item_count: number;
  total_quantity: number;
  calculations: {
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    total_amount: number;
  };
}

// Order types
export interface Order {
  id: number;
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
  created_at: string;
  updated_at: string;
  items: OrderItem[];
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
  created_at: string;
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

// Auth API Response types
export interface AuthResponse {
  token: string;
  user: User;
}

export interface UserProfileResponse {
  user: User;
}

export interface OrdersResponse {
  orders: Order[];
}

export interface OrderResponse {
  order: Order;
}

export interface CreateOrderResponse {
  order: Order;
  client_secret: string;
}

// Filter and search types
export interface ProductFilters {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
}

export interface SortOption {
  value: string;
  label: string;
}
