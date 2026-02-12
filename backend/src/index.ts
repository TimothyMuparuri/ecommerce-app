import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import dotenv from "dotenv";
import path from "path";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import { requestLogger } from "./middleware/requestLogger";
import {
  sanitizeInput,
  maliciousInputDetection,
} from "./middleware/sanitization";
import {
  imageNormalizationMiddleware,
  logMissingImages,
} from "./middleware/imageNormalization";
import { logger } from "./utils/logger";
import authRoutes from "./routes/auth";
import userRoutes from "./routes/users";
import categoryRoutes from "./routes/categories";
import productRoutes from "./routes/products";
import cartRoutes from "./routes/cart";
import orderRoutes from "./routes/orders";
import adminRoutes from "./routes/admin";
import storeRoutes from "./routes/stores";
import contactRoutes from "./routes/contact";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security and performance middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(compression()); // Enable gzip compression
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Map /images to /uploads for backward compatibility
app.use("/images", express.static(path.join(process.cwd(), "uploads")));

// Request logging middleware
app.use(requestLogger);

// Input sanitization and security middleware
app.use(sanitizeInput);
app.use(maliciousInputDetection);

// Image path normalization middleware (before static file serving)
app.use(logMissingImages);
app.use(imageNormalizationMiddleware);

// Static file serving for uploads
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/contact", contactRoutes);

// Default API route
app.use("/api", (req, res) => {
  res.json({ message: "Tech E-commerce API is running!" });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Global error handlers
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection", new Error(String(reason)), { promise });
});

// Start server
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    logger.info(`Server started on port ${PORT}`, {
      environment: process.env.NODE_ENV,
      port: PORT,
    });
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
  });
}

export default app;
