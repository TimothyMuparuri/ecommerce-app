import { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { ImageService } from "../services/imageService";
import { logger } from "../utils/logger";

/**
 * Middleware to handle image path normalization and fallback serving
 * Converts /images/products/ requests to /uploads/products/ and serves fallbacks when needed
 */
export function imageNormalizationMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Only handle requests that start with /images/products/
  if (!req.path.startsWith("/images/products/")) {
    return next();
  }

  try {
    // Extract the filename from the request path
    const filename = path.basename(req.path);
    const normalizedPath = `/uploads/products/${filename}`;
    const fullFilePath = path.join(
      process.cwd(),
      "uploads",
      "products",
      filename
    );

    // Check if the actual file exists
    if (fs.existsSync(fullFilePath)) {
      // File exists, redirect to the correct path
      logger.info(`Image found, redirecting: ${req.path} -> ${normalizedPath}`);
      return res.redirect(301, normalizedPath);
    }

    // File doesn't exist, serve a fallback placeholder
    logger.warn(`Image not found, serving fallback: ${req.path}`, {
      requestedPath: req.path,
      normalizedPath,
      fullFilePath,
    });

    // Try to create a placeholder if it doesn't exist
    const placeholderPath = path.join(
      process.cwd(),
      "uploads",
      "products",
      filename
    );
    if (!fs.existsSync(placeholderPath)) {
      // Extract product name from filename (remove extension and clean up)
      const productName = filename
        .replace(/\.[^/.]+$/, "") // Remove extension
        .replace(/[-_]/g, " ") // Replace dashes and underscores with spaces
        .replace(/\d+$/, "") // Remove trailing numbers
        .trim();

      // Create placeholder asynchronously (don't block the request)
      ImageService.createPlaceholderImage(
        productName || "Product",
        filename
      ).catch((error) => {
        logger.error("Failed to create placeholder image", error as Error, {
          filename,
        });
      });
    }

    // Serve the placeholder or a generic fallback
    if (fs.existsSync(placeholderPath)) {
      return res.sendFile(placeholderPath);
    }

    // If we can't create a placeholder, serve a simple response
    res.status(200);
    res.setHeader("Content-Type", "image/svg+xml");
    res.send(`
      <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6" stroke="#d1d5db" stroke-width="2"/>
        <text x="50%" y="45%" text-anchor="middle" font-family="Arial" font-size="16" fill="#6b7280">
          Image Not Available
        </text>
        <text x="50%" y="60%" text-anchor="middle" font-family="Arial" font-size="12" fill="#9ca3af">
          ${filename}
        </text>
      </svg>
    `);
  } catch (error) {
    logger.error("Error in image normalization middleware", error as Error, {
      path: req.path,
    });
    next(error);
  }
}

/**
 * Middleware to log missing image requests for administrative review
 */
export function logMissingImages(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Only log requests to image paths that result in 404s
  if (req.path.startsWith("/images/") || req.path.startsWith("/uploads/")) {
    const originalSend = res.send;
    const originalStatus = res.status;
    let statusCode = 200;

    // Override status method to capture status code
    res.status = function (code: number) {
      statusCode = code;
      return originalStatus.call(this, code);
    };

    // Override send method to log 404s
    res.send = function (body: any) {
      if (statusCode === 404) {
        logger.warn("Missing image request", {
          path: req.path,
          userAgent: req.get("User-Agent"),
          referer: req.get("Referer"),
          ip: req.ip,
          timestamp: new Date().toISOString(),
        });
      }
      return originalSend.call(this, body);
    };
  }

  next();
}
