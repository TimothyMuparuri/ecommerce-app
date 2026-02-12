import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Layout } from './components/layout';
import { ProtectedRoute } from './components/auth';
import { LoadingSpinner, ErrorBoundary } from './components/common';

// Lazy load pages for code splitting
const ProductsPage = React.lazy(() => import('./pages/ProductsPage'));
const SearchPage = React.lazy(() => import('./pages/SearchPage'));
const ProductDetailPage = React.lazy(() => import('./pages/ProductDetailPage'));
const CartPage = React.lazy(() => import('./pages/CartPage'));
const LoginPage = React.lazy(() => import('./pages/LoginPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = React.lazy(() => import('./pages/ResetPasswordPage'));
const AccountPage = React.lazy(() => import('./pages/AccountPage'));
const CheckoutPage = React.lazy(() => import('./pages/CheckoutPage'));
const OrderConfirmationPage = React.lazy(() => import('./pages/OrderConfirmationPage'));
const AdminLoginPage = React.lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = React.lazy(() => import('./pages/AdminDashboardPage'));
const AdminProductsPage = React.lazy(() => import('./pages/AdminProductsPage'));
const AdminCategoriesPage = React.lazy(() => import('./pages/AdminCategoriesPage'));
const AdminOrdersPage = React.lazy(() => import('./pages/AdminOrdersPage'));
const AdminUsersPage = React.lazy(() => import('./pages/AdminUsersPage'));
const AdminAnalyticsPage = React.lazy(() => import('./pages/AdminAnalyticsPage'));
const AdminOrderDetailPage = React.lazy(() => import('./pages/AdminOrderDetailPage'));
const AdminProductFormPage = React.lazy(() => import('./pages/AdminProductFormPage'));
const StoreLocatorPage = React.lazy(() => import('./pages/StoreLocatorPage'));
const ContactPage = React.lazy(() => import('./pages/ContactPage'));
const AdminLayout = React.lazy(() => import('./components/layout/AdminLayout'));

// Loading component for suspense fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <LoadingSpinner size="lg" />
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <div className="App">
        <Suspense fallback={<PageLoader />}>
          <Routes>
        <Route path="/" element={
          <Layout>
            <div className="container mx-auto px-4 py-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-4">
                Welcome to Enset
              </h2>
              <p className="text-gray-600 mb-6">
                Your destination for cutting-edge technology products. Browse our extensive 
                catalog of laptops, desktops, servers, printers, and consumer electronics.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card p-6">
                  <h3 className="text-xl font-semibold mb-2">Latest Products</h3>
                  <p className="text-gray-600">Discover the newest technology products in our catalog.</p>
                </div>
                <div className="card p-6">
                  <h3 className="text-xl font-semibold mb-2">Best Deals</h3>
                  <p className="text-gray-600">Find amazing deals on top-rated technology products.</p>
                </div>
                <div className="card p-6">
                  <h3 className="text-xl font-semibold mb-2">Expert Support</h3>
                  <p className="text-gray-600">Get help from our technology experts and support team.</p>
                </div>
              </div>
            </div>
          </Layout>
        } />
        <Route path="/products" element={
          <Layout showSidebar={true}>
            <Suspense fallback={<PageLoader />}>
              <ProductsPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/search" element={
          <Layout showSidebar={true}>
            <Suspense fallback={<PageLoader />}>
              <SearchPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/categories/*" element={
          <Layout showSidebar={true}>
            <Suspense fallback={<PageLoader />}>
              <ProductsPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/products/:id" element={
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <ProductDetailPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/cart" element={
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <CartPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/login" element={
          <Suspense fallback={<PageLoader />}>
            <LoginPage />
          </Suspense>
        } />
        <Route path="/register" element={
          <Suspense fallback={<PageLoader />}>
            <RegisterPage />
          </Suspense>
        } />
        <Route path="/forgot-password" element={
          <Suspense fallback={<PageLoader />}>
            <ForgotPasswordPage />
          </Suspense>
        } />
        <Route path="/reset-password" element={
          <Suspense fallback={<PageLoader />}>
            <ResetPasswordPage />
          </Suspense>
        } />
        <Route path="/account" element={
          <ProtectedRoute>
            <Layout>
              <Suspense fallback={<PageLoader />}>
                <AccountPage />
              </Suspense>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute>
            <Layout>
              <Suspense fallback={<PageLoader />}>
                <CheckoutPage />
              </Suspense>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/order-confirmation/:orderId" element={
          <ProtectedRoute>
            <Layout>
              <Suspense fallback={<PageLoader />}>
                <OrderConfirmationPage />
              </Suspense>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/stores" element={
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <StoreLocatorPage />
            </Suspense>
          </Layout>
        } />
        <Route path="/contact" element={
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <ContactPage />
            </Suspense>
          </Layout>
        } />
        
        {/* Admin Routes */}
        <Route path="/admin/login" element={
          <Suspense fallback={<PageLoader />}>
            <AdminLoginPage />
          </Suspense>
        } />
        <Route path="/admin" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminDashboardPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/products" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminProductsPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/products/new" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminProductFormPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/products/:id/edit" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminProductFormPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/categories" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminCategoriesPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/orders" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminOrdersPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminUsersPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/analytics" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminAnalyticsPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/orders/:orderId" element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout>
                <AdminOrderDetailPage />
              </AdminLayout>
            </Suspense>
          </ProtectedRoute>
        } />
        </Routes>
      </Suspense>
      
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      </div>
    </ErrorBoundary>
  );
}

export default App;