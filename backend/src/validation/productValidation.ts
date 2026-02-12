import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../types";

export const validateProductCreation = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors: string[] = [];
  const { name, slug, price, sku, stock_quantity, category_id } = req.body;

  // Validate name
  if (!name || typeof name !== "string") {
    errors.push("Name is required and must be a string");
  } else if (name.length < 2) {
    errors.push("Name must be at least 2 characters long");
  } else if (name.length > 255) {
    errors.push("Name must not exceed 255 characters");
  }

  // Validate slug
  if (!slug || typeof slug !== "string") {
    errors.push("Slug is required and must be a string");
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.push(
      "Slug must contain only lowercase letters, numbers, and hyphens"
    );
  } else if (slug.length > 255) {
    errors.push("Slug must not exceed 255 characters");
  }

  // Validate price
  if (price === undefined || price === null) {
    errors.push("Price is required");
  } else {
    const priceNum = parseFloat(price);
    if (isNaN(priceNum)) {
      errors.push("Price must be a valid number");
    } else if (priceNum < 0) {
      errors.push("Price must be at least 0");
    } else if (priceNum > 999999.99) {
      errors.push("Price must not exceed 999999.99");
    }
  }

  // Validate SKU
  if (!sku || typeof sku !== "string") {
    errors.push("SKU is required and must be a string");
  } else if (!/^[A-Z0-9-_]+$/.test(sku)) {
    errors.push(
      "SKU must contain only uppercase letters, numbers, hyphens, and underscores"
    );
  } else if (sku.length > 50) {
    errors.push("SKU must not exceed 50 characters");
  }

  // Validate stock quantity (optional)
  if (stock_quantity !== undefined) {
    const stockNum = parseInt(stock_quantity);
    if (isNaN(stockNum)) {
      errors.push("Stock quantity must be a valid number");
    } else if (stockNum < 0) {
      errors.push("Stock quantity must be at least 0");
    } else if (stockNum > 999999) {
      errors.push("Stock quantity must not exceed 999999");
    }
  }

  // Validate category_id (optional)
  if (category_id !== undefined && category_id !== null && category_id !== "") {
    const categoryNum = parseInt(category_id);
    if (isNaN(categoryNum) || categoryNum <= 0) {
      errors.push("Category ID must be a positive integer");
    }
  }

  if (errors.length > 0) {
    const response: ApiResponse = {
      success: false,
      error: {
        message: "Validation failed",
        code: "VALIDATION_ERROR",
      },
    };
    res.status(400).json({ ...response, errors });
    return;
  }

  next();
};

export const validateProductUpdate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors: string[] = [];
  const { name, slug, price, sku, stock_quantity, category_id } = req.body;

  // Validate name (optional for updates)
  if (name !== undefined) {
    if (typeof name !== "string") {
      errors.push("Name must be a string");
    } else if (name.length < 2) {
      errors.push("Name must be at least 2 characters long");
    } else if (name.length > 255) {
      errors.push("Name must not exceed 255 characters");
    }
  }

  // Validate slug (optional for updates)
  if (slug !== undefined) {
    if (typeof slug !== "string") {
      errors.push("Slug must be a string");
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.push(
        "Slug must contain only lowercase letters, numbers, and hyphens"
      );
    } else if (slug.length > 255) {
      errors.push("Slug must not exceed 255 characters");
    }
  }

  // Validate price (optional for updates)
  if (price !== undefined) {
    const priceNum = parseFloat(price);
    if (isNaN(priceNum)) {
      errors.push("Price must be a valid number");
    } else if (priceNum < 0) {
      errors.push("Price must be at least 0");
    } else if (priceNum > 999999.99) {
      errors.push("Price must not exceed 999999.99");
    }
  }

  // Validate SKU (optional for updates)
  if (sku !== undefined) {
    if (typeof sku !== "string") {
      errors.push("SKU must be a string");
    } else if (!/^[A-Z0-9-_]+$/.test(sku)) {
      errors.push(
        "SKU must contain only uppercase letters, numbers, hyphens, and underscores"
      );
    } else if (sku.length > 50) {
      errors.push("SKU must not exceed 50 characters");
    }
  }

  // Validate stock quantity (optional for updates)
  if (stock_quantity !== undefined) {
    const stockNum = parseInt(stock_quantity);
    if (isNaN(stockNum)) {
      errors.push("Stock quantity must be a valid number");
    } else if (stockNum < 0) {
      errors.push("Stock quantity must be at least 0");
    } else if (stockNum > 999999) {
      errors.push("Stock quantity must not exceed 999999");
    }
  }

  // Validate category_id (optional for updates)
  if (category_id !== undefined && category_id !== null && category_id !== "") {
    const categoryNum = parseInt(category_id);
    if (isNaN(categoryNum) || categoryNum <= 0) {
      errors.push("Category ID must be a positive integer");
    }
  }

  if (errors.length > 0) {
    const response: ApiResponse = {
      success: false,
      error: {
        message: "Validation failed",
        code: "VALIDATION_ERROR",
      },
    };
    res.status(400).json({ ...response, errors });
    return;
  }

  next();
};

export const validateImageUpload = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors: string[] = [];

  // Check if files were uploaded
  if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
    errors.push("At least one image file is required");
  } else {
    // Validate each file
    req.files.forEach((file, index) => {
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        errors.push(`Image ${index + 1}: File size must not exceed 5MB`);
      }

      // Check file type
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
      ];
      if (!allowedTypes.includes(file.mimetype)) {
        errors.push(
          `Image ${index + 1}: Only JPEG, PNG, GIF, and WebP images are allowed`
        );
      }
    });
  }

  if (errors.length > 0) {
    const response: ApiResponse = {
      success: false,
      error: {
        message: "Image validation failed",
        code: "IMAGE_VALIDATION_ERROR",
      },
    };
    res.status(400).json({ ...response, errors });
    return;
  }

  next();
};

export const validateSpecifications = (specifications: any): string[] => {
  const errors: string[] = [];

  if (specifications && typeof specifications === "object") {
    // Validate that specifications is a proper object
    try {
      const spec =
        typeof specifications === "string"
          ? JSON.parse(specifications)
          : specifications;

      // Check for valid specification structure
      if (Array.isArray(spec)) {
        spec.forEach((item, index) => {
          if (!item.category || typeof item.category !== "string") {
            errors.push(
              `Specification ${
                index + 1
              }: Category is required and must be a string`
            );
          }
          if (!item.name || typeof item.name !== "string") {
            errors.push(
              `Specification ${
                index + 1
              }: Name is required and must be a string`
            );
          }
          if (!item.value || typeof item.value !== "string") {
            errors.push(
              `Specification ${
                index + 1
              }: Value is required and must be a string`
            );
          }
        });
      } else if (typeof spec === "object") {
        // Allow key-value pairs as well
        Object.entries(spec).forEach(([key, value]) => {
          if (typeof key !== "string" || key.trim() === "") {
            errors.push(
              `Specification key "${key}" must be a non-empty string`
            );
          }
          if (
            typeof value !== "string" &&
            typeof value !== "number" &&
            typeof value !== "boolean"
          ) {
            errors.push(
              `Specification value for "${key}" must be a string, number, or boolean`
            );
          }
        });
      }
    } catch (e) {
      errors.push("Specifications must be valid JSON");
    }
  }

  return errors;
};
