import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { CartItem } from '../types';
import { useCart } from '../hooks';
import { LoadingSpinner, ErrorMessage } from '../components/common';
import { formatPrice, toNumber } from '../utils/formatters';

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { cart, loading, error, updateQuantity, removeItem, clearCart } = useCart();
  const [updatingItems, setUpdatingItems] = useState<Set<number>>(new Set());

  const handleUpdateQuantity = async (productId: number, newQuantity: number) => {
    if (newQuantity < 1) return;

    setUpdatingItems(prev => new Set(prev).add(productId));
    const success = await updateQuantity(productId, newQuantity);
    setUpdatingItems(prev => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
  };

  const handleRemoveItem = async (productId: number) => {
    setUpdatingItems(prev => new Set(prev).add(productId));
    const success = await removeItem(productId);
    setUpdatingItems(prev => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
  };

  const handleCheckout = () => {
    if (!cart || cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorMessage message={error} />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8 text-center py-12">
        <div className="text-6xl text-gray-300 mb-4">🛒</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Your cart is empty</h2>
        <p className="text-gray-600 mb-8">
          Looks like you haven't added any items to your cart yet.
        </p>
        <Link to="/products" className="btn btn-primary">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item: CartItem) => (
            <div
              key={item.id}
              className="bg-white rounded-lg border p-6 flex flex-col sm:flex-row gap-4"
            >
              <img
                src={item.product_image || '/placeholder-product.svg'}
                alt={item.product_name}
                className="w-24 h-24 object-cover rounded-lg"
              />

              <div className="flex-grow space-y-2">
                <Link
                  to={`/products/${item.product_id}`}
                  className="text-lg font-semibold hover:text-primary-600"
                >
                  {item.product_name}
                </Link>

                <p className="text-lg font-bold text-primary-600">
                  {formatPrice(item.product_price)}
                </p>

                {/* Quantity Controls */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Quantity:</span>
                  <div className="flex items-center border rounded-md">
                    <button
                      onClick={() => handleUpdateQuantity(item.product_id, toNumber(item.quantity) - 1)}
                      disabled={toNumber(item.quantity) <= 1 || updatingItems.has(item.product_id)}
                      className="px-2 py-1 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                    >
                      -
                    </button>
                    <span className="px-3 py-1 border-x text-center min-w-[3rem]">
                      {updatingItems.has(item.product_id) ? '...' : item.quantity}
                    </span>
                    <button
                      onClick={() => handleUpdateQuantity(item.product_id, toNumber(item.quantity) + 1)}
                      disabled={updatingItems.has(item.product_id) || toNumber(item.quantity) >= toNumber(item.product_stock)}
                      className="px-2 py-1 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end space-y-4">
                <div className="text-lg font-bold">
                  {formatPrice(item.line_total)}
                </div>

                <button
                  onClick={() => handleRemoveItem(item.product_id)}
                  disabled={updatingItems.has(item.product_id)}
                  className="text-red-600 text-sm hover:text-red-800 disabled:opacity-50"
                >
                  {updatingItems.has(item.product_id) ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-lg border p-6">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPrice(cart.calculations.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{formatPrice(cart.calculations.tax_amount)}</span>
          </div>
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>{formatPrice(cart.calculations.total_amount)}</span>
          </div>

          <button
            onClick={handleCheckout}
            className="btn btn-primary w-full mt-6"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
