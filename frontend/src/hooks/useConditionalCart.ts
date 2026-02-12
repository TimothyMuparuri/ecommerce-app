import { useState, useEffect, useCallback } from "react";
import { Cart } from "../types";
import { apiClient } from "../services/api";
import useAuth from "./useAuth";

export const useConditionalCart = () => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const fetchCart = useCallback(async () => {
    // Only fetch if user is authenticated and auth is not loading
    if (authLoading || !isAuthenticated) {
      setCart(null);
      setLoading(false);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get<Cart>("/cart/summary");

      if (response.success && response.data) {
        const cartData = response.data;
        if (cartData && typeof cartData === "object") {
          const normalizedCart = {
            items: (cartData.items || []).map((item: any) => ({
              ...item,
              product_price: Number(item.product_price) || 0,
              line_total: Number(item.line_total) || 0,
              product_stock: Number(item.product_stock) || 0,
              quantity: Number(item.quantity) || 0,
            })),
            subtotal: Number(cartData.subtotal) || 0,
            item_count: Number(cartData.item_count) || 0,
            total_quantity: Number(cartData.total_quantity) || 0,
            calculations: {
              subtotal: Number(cartData.calculations?.subtotal) || 0,
              tax_amount: Number(cartData.calculations?.tax_amount) || 0,
              shipping_amount:
                Number(cartData.calculations?.shipping_amount) || 0,
              total_amount: Number(cartData.calculations?.total_amount) || 0,
            },
          };
          setCart(normalizedCart);
        } else {
          setError("Invalid cart data received");
        }
      } else {
        setError(response.error?.message || "Failed to load cart");
      }
    } catch (err) {
      setError("Failed to load cart");
      console.error("Error fetching cart:", err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  // Only fetch cart when authentication is confirmed
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchCart();
    }
  }, [fetchCart, authLoading, isAuthenticated]);

  // Listen for global cart update events so header/cart icon stay in sync
  useEffect(() => {
    const handleCartUpdated = () => {
      if (!authLoading && isAuthenticated) {
        fetchCart();
      }
    };

    window.addEventListener("cart:updated", handleCartUpdated);
    return () => window.removeEventListener("cart:updated", handleCartUpdated);
  }, [fetchCart, authLoading, isAuthenticated]);

  const cartItemCount = cart?.total_quantity || 0;

  return {
    cart,
    loading,
    error,
    cartItemCount,
    fetchCart,
  };
};
