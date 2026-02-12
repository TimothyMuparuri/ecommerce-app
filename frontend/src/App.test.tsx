import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from 'react-query';
import { store } from './store';
import App from './App';

// Mock the useCart hook
jest.mock('./hooks', () => ({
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

// Create a test wrapper component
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

describe('App', () => {
  it('renders welcome message', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );
    
    const welcomeElement = screen.getByText(/Welcome to Enset/i);
    expect(welcomeElement).toBeInTheDocument();
  });

  it('renders header with title', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );
    
    const headerElement = screen.getByRole('banner');
    expect(headerElement).toBeInTheDocument();
    expect(headerElement).toHaveTextContent('Enset');
  });
});