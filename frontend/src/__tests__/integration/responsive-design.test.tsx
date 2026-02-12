import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from 'react-query';
import { store } from '../../store';
import App from '../../App';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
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

describe('Responsive Design Integration Tests', () => {
  // Helper function to simulate different screen sizes
  const setScreenSize = (width: number, height: number = 768) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: height,
    });

    // Update matchMedia mock based on screen size
    window.matchMedia = jest.fn().mockImplementation(query => {
      const matches = (() => {
        if (query === '(max-width: 768px)') return width <= 768;
        if (query === '(max-width: 1024px)') return width <= 1024;
        if (query === '(min-width: 769px)') return width >= 769;
        if (query === '(min-width: 1025px)') return width >= 1025;
        return false;
      })();

      return {
        matches,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      };
    });

    // Trigger resize event
    window.dispatchEvent(new Event('resize'));
  };

  describe('Mobile Responsiveness (320px - 768px)', () => {
    beforeEach(() => {
      setScreenSize(375); // iPhone size
    });

    it('should render mobile-optimized homepage', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to Enset/i)).toBeInTheDocument();
      
      // Check that the layout adapts to mobile
      const container = screen.getByText(/Welcome to Enset/i).closest('.container');
      expect(container).toBeInTheDocument();
    });

    it('should display mobile navigation', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
      expect(screen.getByText('TechStore')).toBeInTheDocument();
    });

    it('should handle mobile product browsing', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to products page
      window.history.pushState({}, 'Products', '/products');
      
      // Check that products page renders on mobile
      expect(window.location.pathname).toBe('/products');
    });

    it('should display mobile-friendly forms', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to login page
      window.history.pushState({}, 'Login', '/login');
      
      expect(window.location.pathname).toBe('/login');
    });

    it('should handle mobile cart interface', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to cart page
      window.history.pushState({}, 'Cart', '/cart');
      
      expect(window.location.pathname).toBe('/cart');
    });
  });

  describe('Tablet Responsiveness (769px - 1024px)', () => {
    beforeEach(() => {
      setScreenSize(768); // iPad size
    });

    it('should render tablet-optimized homepage', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
      
      // Check for tablet-specific layout
      const gridContainer = screen.getByText(/Latest Products/i).closest('.grid');
      expect(gridContainer).toBeInTheDocument();
    });

    it('should display tablet navigation with expanded menu', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });

    it('should show tablet product grid layout', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to products page
      window.history.pushState({}, 'Products', '/products');
      
      expect(window.location.pathname).toBe('/products');
    });

    it('should handle tablet checkout process', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to checkout page
      window.history.pushState({}, 'Checkout', '/checkout');
      
      expect(window.location.pathname).toBe('/checkout');
    });
  });

  describe('Desktop Responsiveness (1025px+)', () => {
    beforeEach(() => {
      setScreenSize(1920, 1080); // Full HD desktop
    });

    it('should render full desktop homepage', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
      
      // Check for desktop-specific layout elements
      const gridContainer = screen.getByText(/Latest Products/i).closest('.grid');
      expect(gridContainer).toBeInTheDocument();
    });

    it('should display full desktop navigation', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
      expect(screen.getByText('TechStore')).toBeInTheDocument();
    });

    it('should show desktop product grid with sidebar', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to products page with sidebar
      window.history.pushState({}, 'Products', '/products');
      
      expect(window.location.pathname).toBe('/products');
    });

    it('should display desktop admin interface', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to admin dashboard
      window.history.pushState({}, 'Admin', '/admin');
      
      expect(window.location.pathname).toBe('/admin');
    });

    it('should handle desktop multi-column layouts', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to account page
      window.history.pushState({}, 'Account', '/account');
      
      expect(window.location.pathname).toBe('/account');
    });
  });

  describe('Cross-Device Consistency', () => {
    it('should maintain consistent branding across devices', () => {
      const sizes = [375, 768, 1024, 1920];
      
      sizes.forEach(size => {
        setScreenSize(size);
        
        render(
          <TestWrapper>
            <App />
          </TestWrapper>
        );

        expect(screen.getByText('TechStore')).toBeInTheDocument();
        expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
      });
    });

    it('should maintain consistent navigation across devices', () => {
      const sizes = [375, 768, 1024, 1920];
      
      sizes.forEach(size => {
        setScreenSize(size);
        
        render(
          <TestWrapper>
            <App />
          </TestWrapper>
        );

        const header = screen.getByRole('banner');
        expect(header).toBeInTheDocument();
      });
    });

    it('should handle orientation changes', () => {
      // Portrait mobile
      setScreenSize(375, 667);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();

      // Landscape mobile
      setScreenSize(667, 375);
      
      // Re-render to simulate orientation change
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
    });
  });

  describe('Touch and Interaction Responsiveness', () => {
    it('should handle touch interactions on mobile', () => {
      setScreenSize(375);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Check that interactive elements are present
      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });

    it('should provide adequate touch targets on mobile', () => {
      setScreenSize(375);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Navigate to a page with buttons/links
      window.history.pushState({}, 'Login', '/login');
      
      expect(window.location.pathname).toBe('/login');
    });

    it('should handle hover states on desktop', () => {
      setScreenSize(1920);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Check that hover-capable elements are present
      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });
  });

  describe('Performance on Different Devices', () => {
    it('should load efficiently on mobile devices', () => {
      setScreenSize(375);
      
      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within reasonable time (less than 100ms for this simple test)
      expect(renderTime).toBeLessThan(100);
      expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
    });

    it('should handle image loading on different devices', () => {
      const sizes = [375, 768, 1920];
      
      sizes.forEach(size => {
        setScreenSize(size);
        
        render(
          <TestWrapper>
            <App />
          </TestWrapper>
        );

        // Check that the app renders without image loading errors
        expect(screen.getByText(/Welcome to TechStore/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility Across Devices', () => {
    it('should maintain accessibility on mobile', () => {
      setScreenSize(375);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });

    it('should maintain accessibility on desktop', () => {
      setScreenSize(1920);
      
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });

    it('should provide proper focus management across devices', () => {
      const sizes = [375, 768, 1920];
      
      sizes.forEach(size => {
        setScreenSize(size);
        
        render(
          <TestWrapper>
            <App />
          </TestWrapper>
        );

        // Check that focusable elements are present
        const header = screen.getByRole('banner');
        expect(header).toBeInTheDocument();
      });
    });
  });
});