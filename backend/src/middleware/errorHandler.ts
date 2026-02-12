import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  // Log error with context
  logger.error(message, err, {
    statusCode,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get("User-Agent"),
    userId: (req as any).user?.id,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  // Log security events for certain errors
  if (statusCode === 401 || statusCode === 403) {
    logger.logSecurityEvent(
      "Unauthorized Access Attempt",
      {
        statusCode,
        message,
        url: req.originalUrl,
      },
      req
    );
  }

  // Don't expose sensitive information in production
  const response: any = {
    success: false,
    error: {
      message:
        statusCode >= 500 && process.env.NODE_ENV === "production"
          ? "Internal Server Error"
          : message,
    },
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === "development") {
    response.error.stack = err.stack;
    response.error.details = {
      method: req.method,
      url: req.originalUrl,
      body: req.body,
      params: req.params,
      query: req.query,
    };
  }

  res.status(statusCode).json(response);
};
