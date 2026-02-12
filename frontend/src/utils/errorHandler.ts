import { toast } from "react-toastify";

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

export class AppError extends Error {
  public status: number;
  public code?: string;
  public details?: any;

  constructor(message: string, status = 500, code?: string, details?: any) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Error type guards
export const isNetworkError = (error: any): boolean => {
  return (
    error.code === "NETWORK_ERROR" ||
    error.message?.includes("Network Error") ||
    !navigator.onLine
  );
};

export const isTimeoutError = (error: any): boolean => {
  return error.code === "ECONNABORTED" || error.message?.includes("timeout");
};

export const isValidationError = (error: any): boolean => {
  return error.status === 400 || error.status === 422;
};

export const isAuthError = (error: any): boolean => {
  return error.status === 401 || error.status === 403;
};

export const isServerError = (error: any): boolean => {
  return error.status >= 500;
};

// Error message generators
export const getErrorMessage = (error: any): string => {
  if (isNetworkError(error)) {
    return "Network connection failed. Please check your internet connection and try again.";
  }

  if (isTimeoutError(error)) {
    return "Request timed out. Please try again.";
  }

  if (isAuthError(error)) {
    return "Authentication failed. Please log in again.";
  }

  if (isServerError(error)) {
    return "Server error occurred. Please try again later.";
  }

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.message) {
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
};

// Error notification helpers
export const showErrorToast = (error: any, customMessage?: string) => {
  const message = customMessage || getErrorMessage(error);
  toast.error(message, {
    position: "top-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

export const showSuccessToast = (message: string) => {
  toast.success(message, {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

export const showWarningToast = (message: string) => {
  toast.warning(message, {
    position: "top-right",
    autoClose: 4000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
};

// Retry logic
export const withRetry = async <T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> => {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Don't retry on client errors (4xx) except for timeout
      if (
        error &&
        typeof error === "object" &&
        "status" in error &&
        typeof (error as any).status === "number"
      ) {
        const err = error as any;

        if (err.status >= 400 && err.status < 500 && !isTimeoutError(err)) {
          throw err;
        }
      }

      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        break;
      }

      // Wait before retrying with exponential backoff
      await new Promise((resolve) => setTimeout(resolve, delay * attempt));
    }
  }

  throw lastError;
};

// Global error handler for unhandled promise rejections
export const setupGlobalErrorHandling = () => {
  window.addEventListener("unhandledrejection", (event) => {
    console.error("Unhandled promise rejection:", event.reason);

    // Prevent the default browser behavior
    event.preventDefault();

    // Show user-friendly error message
    showErrorToast(event.reason, "An unexpected error occurred");
  });

  window.addEventListener("error", (event) => {
    console.error("Global error:", event.error);

    // Show user-friendly error message for critical errors
    if (event.error instanceof Error) {
      showErrorToast(event.error, "A critical error occurred");
    }
  });
};

// Form validation error helpers
export const getFieldError = (
  errors: any,
  fieldName: string
): string | undefined => {
  if (errors && errors[fieldName]) {
    if (Array.isArray(errors[fieldName])) {
      return errors[fieldName][0];
    }
    return errors[fieldName];
  }
  return undefined;
};

export const hasFieldError = (errors: any, fieldName: string): boolean => {
  return Boolean(getFieldError(errors, fieldName));
};
