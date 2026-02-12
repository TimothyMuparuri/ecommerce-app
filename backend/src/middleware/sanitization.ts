import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

// HTML entities to escape
const htmlEntities: { [key: string]: string } = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
};

// Escape HTML entities
export const escapeHtml = (str: string): string => {
  return String(str).replace(/[&<>"'\/]/g, (s) => htmlEntities[s]);
};

// Remove potentially dangerous characters
export const sanitizeString = (str: string): string => {
  if (typeof str !== "string") return str;

  // Remove null bytes
  str = str.replace(/\0/g, "");

  // Remove control characters except newlines and tabs
  str = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  // Trim whitespace
  str = str.trim();

  return str;
};

// Sanitize object recursively
export const sanitizeObject = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === "string") {
    return sanitizeString(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }

  if (typeof obj === "object") {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }

  return obj;
};

// Middleware to sanitize request body
export const sanitizeInput = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.body) {
      req.body = sanitizeObject(req.body);
    }

    if (req.query) {
      req.query = sanitizeObject(req.query);
    }

    if (req.params) {
      req.params = sanitizeObject(req.params);
    }

    next();
  } catch (error) {
    logger.error("Input sanitization failed", error as Error, {
      method: req.method,
      url: req.originalUrl,
      body: req.body,
    });

    res.status(400).json({
      success: false,
      error: {
        message: "Invalid input data",
      },
    });
  }
};

// SQL injection detection patterns
const sqlInjectionPatterns = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
  /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
  /(--|\/\*|\*\/|;)/,
  /(\b(CHAR|NCHAR|VARCHAR|NVARCHAR)\s*\()/i,
  /(\b(WAITFOR|DELAY)\b)/i,
];

// XSS detection patterns
const xssPatterns = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /<img[^>]+src[^>]*>/gi,
];

// Check for malicious patterns
export const detectMaliciousInput = (
  input: string
): { isMalicious: boolean; type?: string; pattern?: string } => {
  // Check for SQL injection
  for (const pattern of sqlInjectionPatterns) {
    if (pattern.test(input)) {
      return {
        isMalicious: true,
        type: "SQL_INJECTION",
        pattern: pattern.toString(),
      };
    }
  }

  // Check for XSS
  for (const pattern of xssPatterns) {
    if (pattern.test(input)) {
      return { isMalicious: true, type: "XSS", pattern: pattern.toString() };
    }
  }

  return { isMalicious: false };
};

// Middleware to detect and block malicious input
export const maliciousInputDetection = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const checkObject = (obj: any, path = ""): boolean => {
    if (typeof obj === "string") {
      const detection = detectMaliciousInput(obj);
      if (detection.isMalicious) {
        logger.logSecurityEvent(
          "Malicious Input Detected",
          {
            type: detection.type,
            pattern: detection.pattern,
            input: obj.substring(0, 100), // Log first 100 chars only
            path,
            method: req.method,
            url: req.originalUrl,
          },
          req
        );
        return true;
      }
    } else if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (checkObject(obj[i], `${path}[${i}]`)) {
          return true;
        }
      }
    } else if (typeof obj === "object" && obj !== null) {
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          if (checkObject(obj[key], path ? `${path}.${key}` : key)) {
            return true;
          }
        }
      }
    }
    return false;
  };

  // Check body, query, and params
  const hasMaliciousInput =
    checkObject(req.body, "body") ||
    checkObject(req.query, "query") ||
    checkObject(req.params, "params");

  if (hasMaliciousInput) {
    res.status(400).json({
      success: false,
      error: {
        message: "Invalid input detected",
      },
    });
    return;
  }

  next();
};
