import express from "express";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import {
  ProductRepository,
  ProductFilters,
  ProductSortOptions,
} from "../repositories/ProductRepository";
import { authenticateToken, requireAdmin } from "../middleware/auth";
import {
  uploadMultiple,
  getFileUrl,
  deleteFile,
  processUploadedImages,
} from "../middleware/upload";
import {
  validateProductCreation,
  validateProductUpdate,
} from "../validation/productValidation";
import { cacheMiddleware, invalidateCache } from "../middleware/cache";
import pool from "../config/database";

const router = express.Router();

// Initialize repository factory
const repositoryFactory = new RepositoryFactory(pool);

// Get all products with filtering, sorting, and pagination
router.get("/", cacheMiddleware({ ttl: 600 }), async (req, res) => {
  try {
    const productRepo = repositoryFactory.getProductRepository();

    // Parse pagination parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    // Parse filters
    const filters: ProductFilters = {};

    if (req.query.category_id) {
      filters.category_id = parseInt(req.query.category_id as string);
    } else if (req.query.category) {
      // Resolve category slug to category_id
      const categoryRepo = repositoryFactory.getCategoryRepository();
      const category = await categoryRepo.findBySlug(
        req.query.category as string,
      );
      if (category) {
        filters.category_id = category.id;
      }
    }

    if (req.query.brand) {
      filters.brand = req.query.brand as string;
    }

    if (req.query.min_price) {
      filters.min_price = parseFloat(req.query.min_price as string);
    }

    if (req.query.max_price) {
      filters.max_price = parseFloat(req.query.max_price as string);
    }

    if (req.query.in_stock === "true") {
      filters.in_stock = true;
    }

    if (req.query.search) {
      filters.search = req.query.search as string;
    }

    // Only show active products to public unless admin
    filters.is_active = true;

    // Parse sorting
    const sortField = (req.query.sort_by as string) || "created_at";
    const sortDirection =
      (req.query.sort_order as string)?.toUpperCase() === "ASC"
        ? "ASC"
        : "DESC";

    const validSortFields = ["name", "price", "created_at", "stock_quantity"];
    const sort: ProductSortOptions = {
      field: validSortFields.includes(sortField)
        ? (sortField as any)
        : "created_at",
      direction: sortDirection as "ASC" | "DESC",
    };

    const products = await productRepo.findWithFilters(
      filters,
      sort,
      limit,
      offset,
    );

    // Get total count for pagination (simplified approach)
    const allProducts = await productRepo.findWithFilters(
      filters,
      sort,
      1000,
      0,
    );
    const totalCount = allProducts.length;
    const totalPages = Math.ceil(totalCount / limit);

    return res.json({
      products,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
      filters: filters,
      sort: sort,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Search products with relevance scoring
router.get("/search", cacheMiddleware({ ttl: 300 }), async (req, res) => {
  try {
    const query = req.query.q as string;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ error: "Search query is required" });
    }

    const productRepo = repositoryFactory.getProductRepository();
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

    const products = await productRepo.searchProducts(query.trim(), limit);

    return res.json({
      query: query.trim(),
      products,
      count: products.length,
    });
  } catch (error) {
    console.error("Error searching products:", error);
    return res.status(500).json({ error: "Failed to search products" });
  }
});

// Get product brands for filtering
router.get("/brands", cacheMiddleware({ ttl: 1800 }), async (req, res) => {
  try {
    const productRepo = repositoryFactory.getProductRepository();
    const brands = await productRepo.getBrands();

    return res.json({ brands });
  } catch (error) {
    console.error("Error fetching brands:", error);
    return res.status(500).json({ error: "Failed to fetch brands" });
  }
});

// Get price range for filtering
router.get("/price-range", cacheMiddleware({ ttl: 1800 }), async (req, res) => {
  try {
    const productRepo = repositoryFactory.getProductRepository();
    const priceRange = await productRepo.getPriceRange();

    return res.json(priceRange);
  } catch (error) {
    console.error("Error fetching price range:", error);
    return res.status(500).json({ error: "Failed to fetch price range" });
  }
});

// Get product by ID or slug
router.get("/:identifier", cacheMiddleware({ ttl: 900 }), async (req, res) => {
  try {
    const { identifier } = req.params;
    const productRepo = repositoryFactory.getProductRepository();

    let product;

    // Check if identifier is numeric (ID) or string (slug)
    if (/^\d+$/.test(identifier)) {
      product = await productRepo.findById(parseInt(identifier));
    } else {
      product = await productRepo.findBySlug(identifier);
    }

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Only show active products to public unless admin
    if (!product.is_active) {
      return res
        .status(404)
        .json({ success: false, error: { message: "Product not found" } });
    }

    return res.json({ success: true, data: product });
  } catch (error) {
    console.error("Error fetching product:", error);
    return res.status(500).json({ error: "Failed to fetch product" });
  }
});

// Admin routes - Upload product images
router.post(
  "/upload-images",
  authenticateToken,
  requireAdmin,
  uploadMultiple("images", 10),
  async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          error: { message: "No images uploaded" },
        });
      }

      const processedImages = processUploadedImages(
        req.files as Express.Multer.File[],
        "products",
      );

      return res.json({
        success: true,
        data: {
          images: processedImages,
          message: `Successfully uploaded ${processedImages.length} image(s)`,
        },
      });
    } catch (error) {
      console.error("Error uploading images:", error);
      return res.status(500).json({
        success: false,
        error: { message: "Failed to upload images" },
      });
    }
  },
);

// Admin routes - Create product
router.post(
  "/",
  authenticateToken,
  requireAdmin,
  validateProductCreation,
  async (req, res) => {
    try {
      const productRepo = repositoryFactory.getProductRepository();

      const {
        name,
        slug,
        description,
        specifications,
        price,
        category_id,
        brand,
        model,
        sku,
        stock_quantity,
        images,
        is_active,
      } = req.body;

      const product = await productRepo.create({
        name,
        slug,
        description,
        specifications,
        price: parseFloat(price),
        category_id: category_id ? parseInt(category_id) : undefined,
        brand,
        model,
        sku,
        stock_quantity: stock_quantity ? parseInt(stock_quantity) : 0,
        images,
        is_active,
      });

      // Invalidate product-related cache
      invalidateCache("/products");

      return res.status(201).json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      if (error instanceof Error) {
        if (error.message.includes("already exists")) {
          return res.status(409).json({ error: error.message });
        }
      }
      return res.status(500).json({ error: "Failed to create product" });
    }
  },
);

// Admin routes - Update product
router.put(
  "/:id",
  authenticateToken,
  requireAdmin,
  validateProductUpdate,
  async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const productRepo = repositoryFactory.getProductRepository();

      const {
        name,
        slug,
        description,
        specifications,
        price,
        category_id,
        brand,
        model,
        sku,
        stock_quantity,
        images,
        is_active,
      } = req.body;

      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (slug !== undefined) updateData.slug = slug;
      if (description !== undefined) updateData.description = description;
      if (specifications !== undefined)
        updateData.specifications = specifications;
      if (price !== undefined) updateData.price = parseFloat(price);
      if (category_id !== undefined)
        updateData.category_id = category_id ? parseInt(category_id) : null;
      if (brand !== undefined) updateData.brand = brand;
      if (model !== undefined) updateData.model = model;
      if (sku !== undefined) updateData.sku = sku;
      if (stock_quantity !== undefined)
        updateData.stock_quantity = parseInt(stock_quantity);
      if (images !== undefined) updateData.images = images;
      if (is_active !== undefined) updateData.is_active = is_active;

      const product = await productRepo.update(productId, updateData);

      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Invalidate product-related cache
      invalidateCache("/products");

      return res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      if (error instanceof Error) {
        if (error.message.includes("already exists")) {
          return res.status(409).json({ error: error.message });
        }
      }
      return res.status(500).json({ error: "Failed to update product" });
    }
  },
);

// Admin routes - Delete product
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const productRepo = repositoryFactory.getProductRepository();

    const success = await productRepo.delete(productId);

    if (!success) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Invalidate product-related cache
    invalidateCache("/products");

    return res.status(204).send();
  } catch (error) {
    console.error("Error deleting product:", error);
    return res.status(500).json({ error: "Failed to delete product" });
  }
});

export default router;
