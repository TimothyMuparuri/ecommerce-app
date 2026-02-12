import axios from "axios";
import { ApiResponse } from "../types";
import { apiCache } from "../utils/cache";
import { AppError, isNetworkError } from "../utils/errorHandler";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:3002/api";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle network errors
    if (isNetworkError(error)) {
      const networkError = new AppError(
        "Network connection failed. Please check your internet connection.",
        0,
        "NETWORK_ERROR",
      );
      return Promise.reject(networkError);
    }

    // Handle timeout errors
    if (error.code === "ECONNABORTED") {
      const timeoutError = new AppError(
        "Request timed out. Please try again.",
        408,
        "TIMEOUT_ERROR",
      );
      return Promise.reject(timeoutError);
    }

    // Handle HTTP errors
    if (error.response) {
      const { status, data } = error.response;

      // Handle unauthorized access
      if (status === 401) {
        console.error("401 Unauthorized error:", {
          url: error.config?.url,
          method: error.config?.method,
          message: data.error?.message,
          fullResponse: data,
          currentPath: window.location.pathname,
        });

        // Only auto-logout if the error is specifically about invalid/expired tokens
        // AND we're not already on the login page
        const isLoginPage = window.location.pathname === "/login";
        const shouldAutoLogout =
          !isLoginPage &&
          (data.error?.message?.includes("Invalid or expired token") ||
            data.error?.message?.includes("Access token required"));

        if (shouldAutoLogout) {
          console.log("Auto-logout triggered due to invalid/expired token");
          console.log("Current token:", localStorage.getItem("auth_token"));
          localStorage.removeItem("auth_token");
          localStorage.removeItem("user_data");

          // Preserve current location for redirect after login
          const currentPath = window.location.pathname;
          const loginUrl = `/login?redirect=${encodeURIComponent(currentPath)}`;
          console.log("Redirecting to:", loginUrl);

          // Use a small delay to prevent race conditions
          setTimeout(() => {
            window.location.href = loginUrl;
          }, 100);
        } else {
          console.log(
            "401 error but not auto-logging out:",
            data.error?.message,
            "isLoginPage:",
            isLoginPage,
          );
        }
        return Promise.reject(
          new AppError(
            data.error?.message || "Authentication required",
            401,
            "AUTH_ERROR",
          ),
        );
      }

      // Handle forbidden access
      if (status === 403) {
        return Promise.reject(
          new AppError("Access forbidden", 403, "FORBIDDEN_ERROR"),
        );
      }

      // Handle validation errors
      if (status === 400 || status === 422) {
        return Promise.reject(
          new AppError(
            data.message || "Validation failed",
            status,
            "VALIDATION_ERROR",
            data.errors,
          ),
        );
      }

      // Handle server errors
      if (status >= 500) {
        return Promise.reject(
          new AppError(
            "Server error occurred. Please try again later.",
            status,
            "SERVER_ERROR",
          ),
        );
      }

      // Handle other HTTP errors
      return Promise.reject(
        new AppError(
          data.message || `HTTP Error ${status}`,
          status,
          "HTTP_ERROR",
        ),
      );
    }

    // Handle other errors
    return Promise.reject(
      new AppError(
        error.message || "An unexpected error occurred",
        500,
        "UNKNOWN_ERROR",
      ),
    );
  },
);

// Helper function to generate cache key
const getCacheKey = (url: string, params?: any): string => {
  const paramString = params ? JSON.stringify(params) : "";
  return `${url}${paramString}`;
};

// Generic API methods with caching
export const apiClient = {
  get: async <T>(
    url: string,
    params?: any,
    useCache = true,
  ): Promise<ApiResponse<T>> => {
    const cacheKey = getCacheKey(url, params);

    // Check cache first for GET requests
    if (useCache) {
      const cachedData = apiCache.get<ApiResponse<T>>(cacheKey);
      if (cachedData) {
        return cachedData;
      }
    }

    const response = await api.get(url, { params });
    const data = response.data;

    // Cache successful GET responses
    if (
      useCache &&
      response.status === 200 &&
      !url.includes("/cart") &&
      !url.includes("/orders")
    ) {
      // Different TTL for different endpoints
      let ttl = 5 * 60 * 1000; // 5 minutes default

      if (url.includes("/products")) {
        ttl = 10 * 60 * 1000; // 10 minutes for products
      } else if (url.includes("/categories")) {
        ttl = 30 * 60 * 1000; // 30 minutes for categories
      }

      apiCache.set(cacheKey, data, ttl);
    }

    return data;
  },

  post: async <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
    const response = await api.post(url, data);

    // Invalidate related cache entries on POST
    if (url.includes("/cart")) {
      apiCache.delete("/cart");
    } else if (url.includes("/orders")) {
      apiCache.delete("/orders");
      apiCache.delete("/cart");
    }

    return response.data;
  },

  put: async <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
    const response = await api.put(url, data);

    // Invalidate related cache entries on PUT
    if (url.includes("/products")) {
      // Clear product-related cache
      const keys = apiCache.getStats().keys;
      keys.forEach((key) => {
        if (key.includes("/products")) {
          apiCache.delete(key);
        }
      });
    } else if (url.includes("/cart")) {
      apiCache.delete("/cart");
    }

    return response.data;
  },

  delete: async <T>(url: string): Promise<ApiResponse<T>> => {
    const response = await api.delete(url);

    // Invalidate related cache entries on DELETE
    if (url.includes("/products")) {
      const keys = apiCache.getStats().keys;
      keys.forEach((key) => {
        if (key.includes("/products")) {
          apiCache.delete(key);
        }
      });
    } else if (url.includes("/cart")) {
      apiCache.delete("/cart");
    }

    return response.data;
  },

  // Upload images with FormData
  uploadImages: async (files: FileList): Promise<ApiResponse<any>> => {
    const formData = new FormData();

    // Add all files to FormData
    Array.from(files).forEach((file) => {
      formData.append("images", file);
    });

    const response = await api.post("/products/upload-images", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};

export default api;
