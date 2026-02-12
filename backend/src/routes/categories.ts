import express from "express";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import { CategoryRepository } from "../repositories/CategoryRepository";
import { ProductRepository } from "../repositories/ProductRepository";
import { authenticateToken, requireAdmin } from "../middleware/auth";
import { uploadSingle, getFileUrl, deleteFile } from "../middleware/upload";
import pool from "../config/database";

const router = express.Router();

// Initialize repository factory
const repositoryFactory = new RepositoryFactory(pool);

// Get all categories (flat list)
router.get("/", async (req, res) => {
  try {
    const categoryRepo = repositoryFactory.getCategoryRepository();

    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const offset = (page - 1) * limit;

    const categories = await categoryRepo.findAll(limit, offset);

    return res.json({
      categories,
      pagination: {
        page,
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Get category hierarchy (nested structure)
router.get("/hierarchy", async (req, res) => {
  try {
    const categoryRepo = repositoryFactory.getCategoryRepository();
    const hierarchy = await categoryRepo.findCategoryHierarchy();

    return res.json({ categories: hierarchy });
  } catch (error) {
    console.error("Error fetching category hierarchy:", error);
    return res
      .status(500)
      .json({ error: "Failed to fetch category hierarchy" });
  }
});

// Get root categories (top-level categories only)
router.get("/root", async (req, res) => {
  try {
    const categoryRepo = repositoryFactory.getCategoryRepository();
    const rootCategories = await categoryRepo.findRootCategories();

    return res.json({ categories: rootCategories });
  } catch (error) {
    console.error("Error fetching root categories:", error);
    return res.status(500).json({ error: "Failed to fetch root categories" });
  }
});

// Get category by ID or slug
router.get("/:identifier", async (req, res) => {
  try {
    const { identifier } = req.params;
    const categoryRepo = repositoryFactory.getCategoryRepository();

    let category;

    // Check if identifier is numeric (ID) or string (slug)
    if (/^\d+$/.test(identifier)) {
      category = await categoryRepo.findById(parseInt(identifier));
    } else {
      category = await categoryRepo.findBySlug(identifier);
    }

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Only show active categories to public
    if (!category.is_active) {
      return res.status(404).json({ error: "Category not found" });
    }

    return res.json(category);
  } catch (error) {
    console.error("Error fetching category:", error);
    return res.status(500).json({ error: "Failed to fetch category" });
  }
});

// Get products in a category
router.get("/:identifier/products", async (req, res) => {
  try {
    const { identifier } = req.params;
    const categoryRepo = repositoryFactory.getCategoryRepository();
    const productRepo = repositoryFactory.getProductRepository();

    // Find category first
    let category;
    if (/^\d+$/.test(identifier)) {
      category = await categoryRepo.findById(parseInt(identifier));
    } else {
      category = await categoryRepo.findBySlug(identifier);
    }

    if (!category || !category.is_active) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Parse pagination parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    // Get products in this category
    const products = await productRepo.findByCategoryId(
      category.id,
      limit,
      offset
    );

    // Get total count for pagination (simplified)
    const allProducts = await productRepo.findByCategoryId(
      category.id,
      1000,
      0
    );
    const totalCount = allProducts.length;
    const totalPages = Math.ceil(totalCount / limit);

    return res.json({
      category,
      products,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching category products:", error);
    return res.status(500).json({ error: "Failed to fetch category products" });
  }
});

// Get child categories
router.get("/:id/children", async (req, res) => {
  try {
    const categoryId = parseInt(req.params.id);
    const categoryRepo = repositoryFactory.getCategoryRepository();

    // Verify parent category exists and is active
    const parentCategory = await categoryRepo.findById(categoryId);
    if (!parentCategory || !parentCategory.is_active) {
      return res.status(404).json({ error: "Category not found" });
    }

    const childCategories = await categoryRepo.findByParentId(categoryId);

    return res.json({
      parentCategory,
      children: childCategories,
    });
  } catch (error) {
    console.error("Error fetching child categories:", error);
    return res.status(500).json({ error: "Failed to fetch child categories" });
  }
});

// Get category path (breadcrumb)
router.get("/:id/path", async (req, res) => {
  try {
    const categoryId = parseInt(req.params.id);
    const categoryRepo = repositoryFactory.getCategoryRepository();

    const path = await categoryRepo.getCategoryPath(categoryId);

    if (path.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    return res.json({ path });
  } catch (error) {
    console.error("Error fetching category path:", error);
    return res.status(500).json({ error: "Failed to fetch category path" });
  }
});

// Admin routes - Create category
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const categoryRepo = repositoryFactory.getCategoryRepository();

    const {
      name,
      slug,
      parent_id,
      description,
      image_url,
      sort_order,
      is_active,
    } = req.body;

    // Basic validation
    if (!name || !slug) {
      return res.status(400).json({
        error: "Missing required fields: name and slug are required",
      });
    }

    // Validate parent category exists if provided
    if (parent_id) {
      const parentCategory = await categoryRepo.findById(parseInt(parent_id));
      if (!parentCategory) {
        return res.status(400).json({ error: "Parent category not found" });
      }
    }

    const category = await categoryRepo.create({
      name,
      slug,
      parent_id: parent_id ? parseInt(parent_id) : undefined,
      description,
      image_url,
      sort_order: sort_order ? parseInt(sort_order) : 0,
      is_active,
    });

    return res.status(201).json(category);
  } catch (error) {
    console.error("Error creating category:", error);
    if (error instanceof Error) {
      if (error.message.includes("already exists")) {
        return res.status(409).json({ error: error.message });
      }
    }
    return res.status(500).json({ error: "Failed to create category" });
  }
});

// Admin routes - Update category
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const categoryId = parseInt(req.params.id);
    const categoryRepo = repositoryFactory.getCategoryRepository();

    const {
      name,
      slug,
      parent_id,
      description,
      image_url,
      sort_order,
      is_active,
    } = req.body;

    // Validate parent category exists if provided
    if (parent_id && parent_id !== categoryId) {
      const parentCategory = await categoryRepo.findById(parseInt(parent_id));
      if (!parentCategory) {
        return res.status(400).json({ error: "Parent category not found" });
      }
    }

    // Prevent setting self as parent
    if (parent_id && parseInt(parent_id) === categoryId) {
      return res
        .status(400)
        .json({ error: "Category cannot be its own parent" });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined) updateData.slug = slug;
    if (parent_id !== undefined)
      updateData.parent_id = parent_id ? parseInt(parent_id) : null;
    if (description !== undefined) updateData.description = description;
    if (image_url !== undefined) updateData.image_url = image_url;
    if (sort_order !== undefined) updateData.sort_order = parseInt(sort_order);
    if (is_active !== undefined) updateData.is_active = is_active;

    const category = await categoryRepo.update(categoryId, updateData);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    return res.json(category);
  } catch (error) {
    console.error("Error updating category:", error);
    if (error instanceof Error) {
      if (error.message.includes("already exists")) {
        return res.status(409).json({ error: error.message });
      }
    }
    return res.status(500).json({ error: "Failed to update category" });
  }
});

// Admin routes - Delete category
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const categoryId = parseInt(req.params.id);
    const categoryRepo = repositoryFactory.getCategoryRepository();

    // Check if category has children
    const hasChildren = await categoryRepo.hasChildren(categoryId);
    if (hasChildren) {
      return res.status(400).json({
        error:
          "Cannot delete category with child categories. Delete or move child categories first.",
      });
    }

    // Check if category has products
    const productRepo = repositoryFactory.getProductRepository();
    const products = await productRepo.findByCategoryId(categoryId, 1, 0);
    if (products.length > 0) {
      return res.status(400).json({
        error:
          "Cannot delete category with products. Move or delete products first.",
      });
    }

    const success = await categoryRepo.delete(categoryId);

    if (!success) {
      return res.status(404).json({ error: "Category not found" });
    }

    return res.status(204).send();
  } catch (error) {
    console.error("Error deleting category:", error);
    return res.status(500).json({ error: "Failed to delete category" });
  }
});

// Upload category image
router.post(
  "/:id/image",
  authenticateToken,
  requireAdmin,
  uploadSingle("image"),
  async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const categoryRepo = repositoryFactory.getCategoryRepository();

      // Verify category exists
      const category = await categoryRepo.findById(categoryId);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }

      // Check if file was uploaded
      if (!req.file) {
        return res.status(400).json({ error: "No image uploaded" });
      }

      // Delete old image if exists
      if (category.image_url) {
        const oldFilename = category.image_url.split("/").pop();
        if (oldFilename) {
          deleteFile(`uploads/categories/${oldFilename}`);
        }
      }

      // Update category with new image URL
      const imageUrl = getFileUrl(req.file.filename, "categories");
      const updatedCategory = await categoryRepo.update(categoryId, {
        image_url: imageUrl,
      });

      return res.json({
        message: "Category image uploaded successfully",
        category: updatedCategory,
        imageUrl: imageUrl,
      });
    } catch (error) {
      console.error("Error uploading category image:", error);
      return res.status(500).json({ error: "Failed to upload category image" });
    }
  }
);

// Delete category image
router.delete(
  "/:id/image",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const categoryRepo = repositoryFactory.getCategoryRepository();

      // Verify category exists
      const category = await categoryRepo.findById(categoryId);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }

      if (!category.image_url) {
        return res
          .status(400)
          .json({ error: "Category has no image to delete" });
      }

      // Delete physical file
      const filename = category.image_url.split("/").pop();
      if (filename) {
        deleteFile(`uploads/categories/${filename}`);
      }

      // Update category to remove image URL
      const updatedCategory = await categoryRepo.update(categoryId, {
        image_url: undefined,
      });

      return res.json({
        message: "Category image deleted successfully",
        category: updatedCategory,
      });
    } catch (error) {
      console.error("Error deleting category image:", error);
      return res.status(500).json({ error: "Failed to delete category image" });
    }
  }
);

export default router;
