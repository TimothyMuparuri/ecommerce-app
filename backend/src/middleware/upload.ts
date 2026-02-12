import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure upload directories exist
const uploadDir = path.join(process.cwd(), "uploads");
const productImagesDir = path.join(uploadDir, "products");
const categoryImagesDir = path.join(uploadDir, "categories");

[uploadDir, productImagesDir, categoryImagesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Determine destination based on route
    if (req.baseUrl.includes("/products")) {
      cb(null, productImagesDir);
    } else if (req.baseUrl.includes("/categories")) {
      cb(null, categoryImagesDir);
    } else {
      cb(null, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

// File filter for images only
const fileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Only image files (jpeg, jpg, png, gif, webp) are allowed"));
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 10, // Maximum 10 files
  },
  fileFilter: fileFilter,
});

// Middleware for single image upload
export const uploadSingle = (fieldName: string = "image") => {
  return upload.single(fieldName);
};

// Middleware for multiple image upload
export const uploadMultiple = (
  fieldName: string = "images",
  maxCount: number = 10
) => {
  return upload.array(fieldName, maxCount);
};

// Middleware for mixed uploads (single + multiple)
export const uploadFields = (fields: { name: string; maxCount?: number }[]) => {
  return upload.fields(fields);
};

// Helper function to get file URL
export const getFileUrl = (
  filename: string,
  type: "products" | "categories" = "products"
) => {
  return `/uploads/${type}/${filename}`;
};

// Helper function to delete file
export const deleteFile = (filepath: string) => {
  try {
    const fullPath = path.join(process.cwd(), filepath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error deleting file:", error);
    return false;
  }
};

// Helper function to process uploaded images
export const processUploadedImages = (
  files: Express.Multer.File[],
  type: "products" | "categories" = "products"
) => {
  return files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    url: getFileUrl(file.filename, type),
    size: file.size,
    mimetype: file.mimetype,
  }));
};
