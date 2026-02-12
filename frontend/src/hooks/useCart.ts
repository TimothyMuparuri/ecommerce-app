import { useState, useEffect, useCallback } from "react";
import { Cart, Product } from "../types";
import { apiClient } from "../services/api";
import { toast } from "react-toastify";
import useAuth from "./useAuth";

export const useCart = () => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const fetchCart = useCallback(async () => {
    // Don't fetch cart if auth is still loading or user is not authenticated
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
        // Ensure the cart has the expected structure
        const cartData = response.data;
        if (cartData && typeof cartData === "object") {
          // Normalize all numeric values to ensure they're numbers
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

  const addToCart = useCallback(
    async (
      product: Product,
      quantity: number = 1,
      variant?: Record<string, string>,
    ) => {
      if (authLoading || !isAuthenticated) {
        toast.error("Please log in to add items to cart");
        return false;
      }

      try {
        setLoading(true);

        const response = await apiClient.post("/cart/items", {
          product_id: product.id,
          quantity,
          variant,
        });

        if (response.success) {
          await fetchCart(); // Refresh cart data
          // Notify other parts of the app (e.g., header) that the cart has changed
          window.dispatchEvent(new CustomEvent("cart:updated"));
          toast.success("Product added to cart!");
          return true;
        } else {
          toast.error(response.error?.message || "Failed to add to cart");
          return false;
        }
      } catch (err) {
        toast.error("Failed to add product to cart");
        console.error("Error adding to cart:", err);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [fetchCart, isAuthenticated],
  );

  const updateQuantity = useCallback(
    async (productId: number, quantity: number) => {
      if (!isAuthenticated) {
        toast.error("Please log in to update cart");
        return false;
      }

      if (quantity < 1) return false;

      try {
        setLoading(true);

        const response = await apiClient.put(`/cart/items/${productId}`, {
          quantity,
        });

        if (response.success) {
          await fetchCart(); // Refresh cart data
          window.dispatchEvent(new CustomEvent("cart:updated"));
          toast.success("Cart updated successfully");
          return true;
        } else {
          toast.error(response.error?.message || "Failed to update cart");
          return false;
        }
      } catch (err) {
        toast.error("Failed to update cart item");
        console.error("Error updating cart item:", err);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [fetchCart, isAuthenticated],
  );

  const removeItem = useCallback(
    async (productId: number) => {
      if (!isAuthenticated) {
        toast.error("Please log in to modify cart");
        return false;
      }

      try {
        setLoading(true);

        const response = await apiClient.delete(`/cart/items/${productId}`);

        if (response.success) {
          await fetchCart(); // Refresh cart data
          window.dispatchEvent(new CustomEvent("cart:updated"));
          toast.success("Item removed from cart");
          return true;
        } else {
          toast.error(response.error?.message || "Failed to remove item");
          return false;
        }
      } catch (err) {
        toast.error("Failed to remove cart item");
        console.error("Error removing cart item:", err);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [fetchCart, isAuthenticated],
  );

  const clearCart = useCallback(async () => {
    if (!isAuthenticated) {
      toast.error("Please log in to clear cart");
      return false;
    }

    try {
      setLoading(true);

      const response = await apiClient.delete("/cart");

      if (response.success) {
        await fetchCart(); // Refresh cart data
        window.dispatchEvent(new CustomEvent("cart:updated"));
        toast.success("Cart cleared");
        return true;
      } else {
        toast.error(response.error?.message || "Failed to clear cart");
        return false;
      }
    } catch (err) {
      toast.error("Failed to clear cart");
      console.error("Error clearing cart:", err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCart, isAuthenticated]);

  // Initialize cart on mount
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const cartItemCount = cart?.total_quantity || 0;

  return {
    cart,
    loading,
    error,
    cartItemCount,
    fetchCart,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
  };
};
