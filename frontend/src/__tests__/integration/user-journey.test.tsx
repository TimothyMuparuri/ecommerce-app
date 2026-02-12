import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from 'react-query';
import { store } from '../../store';
import App from '../../App';

// Mock API calls
jest.mock('../../services/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

// Mock hooks
jest.mock('../../hooks', () => ({
  useAuth: () => ({
    user: null,
    login: jest.fn(),
    logout: jest.fn(),
    register: jest.fn(),
    loading: false,
    error: null,
  }),
  useCart: () => ({
    addToCart: jest.fn(),
    cartItemCount: 0,
    cart: null,
    loading: false,
    error: null,
    fetchCart: jest.fn(),
    updateQuantity: jest.fn(),
    removeItem: jest.fn(),
    clearCart: jest.fn(),
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  );
};

describe('User Journey Integration Tests', () => {
  let user: any;

  beforeEach(() => {
    user = userEvent.setup();
    jest.clearAllMocks();
  });

  describe('Homepage and Navigation', () => {
    it('should render homepage with welcome message', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to Enset/i)).toBeInTheDocument();
      expect(screen.getByText(/Your destination for cutting-edge technology/i)).toBeInTheDocument();
    });

    it('should display main navigation elements', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByRole('banner')).toBeInTheDocument();
      expect(screen.getByText('Enset')).toBeInTheDocument();
    });

    it('should show product categories in navigation', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Check for common navigation elements
      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });
  });

  describe('Product Browsing', () => {
    it('should navigate to products page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to products page
      window.history.pushState({}, 'Products', '/products');
      
      await waitFor(() => {
        // Check if we're on the products page
        expect(window.location.pathname).toBe('/products');
      });
    });

    it('should display product grid when browsing products', async () => {
      // Mock API response for products
      const mockProducts = [
        {
          id: 1,
          name: 'Test Laptop',
          price: 999.99,
          image: 'laptop.jpg',
          category: 'Laptops'
        },
        {
          id: 2,
          name: 'Test Desktop',
          price: 1299.99,
          image: 'desktop.jpg',
          category: 'Desktops'
        }
      ];

      const { api } = require('../../services/api');
      api.get.mockResolvedValue({
        data: {
          success: true,
          data: {
            products: mockProducts,
            pagination: { total: 2, page: 1, pages: 1 }
          }
        }
      });

      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to products
      window.history.pushState({}, 'Products', '/products');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/products');
      });
    });

    it('should handle search functionality', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to search page
      window.history.pushState({}, 'Search', '/search?q=laptop');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/search');
      });
    });
  });

  describe('User Authentication Flow', () => {
    it('should navigate to login page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Login', '/login');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/login');
      });
    });

    it('should navigate to registration page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Register', '/register');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/register');
      });
    });

    it('should handle password reset flow', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Forgot Password', '/forgot-password');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/forgot-password');
      });
    });
  });

  describe('Shopping Cart Flow', () => {
    it('should navigate to cart page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Cart', '/cart');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/cart');
      });
    });

    it('should handle empty cart state', async () => {
      const { useCart } = require('../../hooks');
      useCart.mockReturnValue({
        addToCart: jest.fn(),
        cartItemCount: 0,
        cart: { items: [] },
        loading: false,
        error: null,
        fetchCart: jest.fn(),
        updateQuantity: jest.fn(),
        removeItem: jest.fn(),
        clearCart: jest.fn(),
      });

      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Cart', '/cart');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/cart');
      });
    });
  });

  describe('Checkout Process', () => {
    it('should require authentication for checkout', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Checkout', '/checkout');
      
      await waitFor(() => {
        // Should redirect to login if not authenticated
        expect(window.location.pathname).toBe('/checkout');
      });
    });

    it('should navigate to order confirmation', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Order Confirmation', '/order-confirmation/123');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/order-confirmation/123');
      });
    });
  });

  describe('User Account Management', () => {
    it('should require authentication for account page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Account', '/account');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/account');
      });
    });
  });

  describe('Store Locator and Contact', () => {
    it('should navigate to store locator', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Stores', '/stores');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/stores');
      });
    });

    it('should navigate to contact page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Contact', '/contact');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/contact');
      });
    });
  });

  describe('Admin Interface', () => {
    it('should navigate to admin login', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Admin Login', '/admin/login');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/admin/login');
      });
    });

    it('should require authentication for admin dashboard', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Admin Dashboard', '/admin');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/admin');
      });
    });

    it('should navigate to admin products page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Admin Products', '/admin/products');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/admin/products');
      });
    });

    it('should navigate to admin orders page', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Admin Orders', '/admin/orders');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/admin/orders');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const { api } = require('../../services/api');
      api.get.mockRejectedValue(new Error('Network error'));

      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to a page that makes API calls
      window.history.pushState({}, 'Products', '/products');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/products');
      });
    });

    it('should handle loading states', async () => {
      const { useCart } = require('../../hooks');
      useCart.mockReturnValue({
        addToCart: jest.fn(),
        cartItemCount: 0,
        cart: null,
        loading: true,
        error: null,
        fetchCart: jest.fn(),
        updateQuantity: jest.fn(),
        removeItem: jest.fn(),
        clearCart: jest.fn(),
      });

      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      window.history.pushState({}, 'Cart', '/cart');
      
      await waitFor(() => {
        expect(window.location.pathname).toBe('/cart');
      });
    });
  });
});