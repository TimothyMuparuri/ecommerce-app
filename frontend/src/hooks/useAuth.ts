import { useState, useEffect } from "react";
import { User } from "../types";
import api from "../services/api";

interface AuthResponse {
  user: User;
  token: string;
}

interface UseAuthReturn {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  logout: () => void;
  updateUser: (userData: User) => void;
  setAuthData: (token: string, userData: User) => void;
}

const useAuth = (): UseAuthReturn => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing auth token on mount
    const token = localStorage.getItem("auth_token");
    const userData = localStorage.getItem("user_data");

    if (token && userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        // Invalid user data, clear storage
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user_data");
      }
    }

    setIsLoading(false);
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      const response = await api.post("/auth/login", { email, password });

      if (response.data.success) {
        const { user: userData, token } = response.data.data;
        localStorage.setItem("auth_token", token);
        localStorage.setItem("user_data", JSON.stringify(userData));
        setUser(userData);
        return { user: userData, token };
      } else {
        throw new Error(response.data.error?.message || "Login failed");
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error?.message || "Login failed");
    }
  };

  const logout = () => {
    console.log("Logout called - clearing auth data");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    setUser(null);
  };

  const updateUser = (userData: User) => {
    localStorage.setItem("user_data", JSON.stringify(userData));
    setUser(userData);
  };

  const setAuthData = (token: string, userData: User) => {
    localStorage.setItem("auth_token", token);
    localStorage.setItem("user_data", JSON.stringify(userData));
    setUser(userData);
  };

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    updateUser,
    setAuthData,
  };
};

export default useAuth;
