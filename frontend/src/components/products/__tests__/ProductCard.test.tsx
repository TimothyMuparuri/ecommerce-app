import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProductCard from '../ProductCard';
import { Product } from '../../../types';

// Mock the useCart hook
jest.mock('../../../hooks', () => ({
  useCart: () => ({
    addToCart: jest.fn(),
    cartItemCount: 0,
    cart: null,
    loading: false,
    error: null,
    fetchCart: jest.fn(),
    updateQuantity: jest.fn(),
    removeItem: jest.fn(),
    clearCart: jest.fn()
  })
}));

const mockProduct: Product = {
  id: 1,
  name: 'Test Laptop',
  slug: 'test-laptop',
  description: 'A great test laptop',
  price: 999.99,
  category_id: 1,
  brand: 'TestBrand',
  model: 'TestModel',
  sku: 'TEST-001',
  stock_quantity: 5,
  images: ['/test-image.jpg'],
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z'
};

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('ProductCard', () => {
  it('renders product information correctly', () => {
    render(
      <TestWrapper>
        <ProductCard product={mockProduct} />
      </TestWrapper>
    );

    expect(screen.getByText('Test Laptop')).toBeInTheDocument();
    expect(screen.getByText('TestBrand')).toBeInTheDocument();
    expect(screen.getByText('$999.99')).toBeInTheDocument();
    expect(screen.getByText('In Stock')).toBeInTheDocument();
    expect(screen.getByText('Add to Cart')).toBeInTheDocument();
  });

  it('shows out of stock when quantity is 0', () => {
    const outOfStockProduct = { ...mockProduct, stock_quantity: 0 };
    
    render(
      <TestWrapper>
        <ProductCard product={outOfStockProduct} />
      </TestWrapper>
    );

    expect(screen.getAllByText('Out of Stock')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /out of stock/i })).toBeDisabled();
  });

  it('calls onAddToCart when add to cart button is clicked', () => {
    const mockAddToCart = jest.fn();
    
    render(
      <TestWrapper>
        <ProductCard product={mockProduct} onAddToCart={mockAddToCart} />
      </TestWrapper>
    );

    const addToCartButton = screen.getByRole('button', { name: /add to cart/i });
    fireEvent.click(addToCartButton);

    expect(mockAddToCart).toHaveBeenCalledWith(mockProduct);
  });

  it('links to product detail page', () => {
    render(
      <TestWrapper>
        <ProductCard product={mockProduct} />
      </TestWrapper>
    );

    const productLink = screen.getByRole('link');
    expect(productLink).toHaveAttribute('href', '/products/1');
  });
});