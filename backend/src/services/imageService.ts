import fs from "fs";
import path from "path";
import { createCanvas } from "canvas";
import { logger } from "../utils/logger";

export class ImageService {
  private static readonly UPLOADS_DIR = path.join(
    process.cwd(),
    "uploads",
    "products"
  );
  private static readonly PLACEHOLDER_WIDTH = 400;
  private static readonly PLACEHOLDER_HEIGHT = 300;

  /**
   * Creates a placeholder image for a product
   */
  static async createPlaceholderImage(
    productName: string,
    filename: string
  ): Promise<string> {
    try {
      // Ensure uploads directory exists
      if (!fs.existsSync(this.UPLOADS_DIR)) {
        fs.mkdirSync(this.UPLOADS_DIR, { recursive: true });
      }

      const canvas = createCanvas(
        this.PLACEHOLDER_WIDTH,
        this.PLACEHOLDER_HEIGHT
      );
      const ctx = canvas.getContext("2d");

      // Set background color
      ctx.fillStyle = "#f3f4f6";
      ctx.fillRect(0, 0, this.PLACEHOLDER_WIDTH, this.PLACEHOLDER_HEIGHT);

      // Add border
      ctx.strokeStyle = "#d1d5db";
      ctx.lineWidth = 2;
      ctx.strokeRect(
        1,
        1,
        this.PLACEHOLDER_WIDTH - 2,
        this.PLACEHOLDER_HEIGHT - 2
      );

      // Add product name text
      ctx.fillStyle = "#6b7280";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Wrap text if too long
      const maxWidth = this.PLACEHOLDER_WIDTH - 40;
      const words = productName.split(" ");
      let lines: string[] = [];
      let currentLine = words[0];

      for (let i = 1; i < words.length; i++) {
        const testLine = currentLine + " " + words[i];
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine.length > 0) {
          lines.push(currentLine);
          currentLine = words[i];
        } else {
          currentLine = testLine;
        }
      }
      lines.push(currentLine);

      // Draw text lines
      const lineHeight = 20;
      const startY =
        this.PLACEHOLDER_HEIGHT / 2 - ((lines.length - 1) * lineHeight) / 2;

      lines.forEach((line, index) => {
        ctx.fillText(
          line,
          this.PLACEHOLDER_WIDTH / 2,
          startY + index * lineHeight
        );
      });

      // Add "No Image Available" text
      ctx.font = "12px Arial";
      ctx.fillStyle = "#9ca3af";
      ctx.fillText(
        "No Image Available",
        this.PLACEHOLDER_WIDTH / 2,
        this.PLACEHOLDER_HEIGHT - 30
      );

      // Save the image
      const imagePath = path.join(this.UPLOADS_DIR, filename);
      const buffer = canvas.toBuffer("image/jpeg", { quality: 0.8 });
      fs.writeFileSync(imagePath, buffer);

      logger.info(`Created placeholder image: ${filename}`, {
        productName,
        imagePath,
      });
      return imagePath;
    } catch (error) {
      logger.error("Failed to create placeholder image", error as Error, {
        productName,
        filename,
      });
      throw error;
    }
  }

  /**
   * Normalizes database image paths to filesystem paths
   */
  static normalizeImagePath(dbPath: string): string {
    // Convert /images/products/ to /uploads/products/
    return dbPath.replace("/images/products/", "/uploads/products/");
  }

  /**
   * Checks if an image file exists
   */
  static imageExists(imagePath: string): boolean {
    const fullPath = path.join(process.cwd(), imagePath.replace(/^\//, ""));
    return fs.existsSync(fullPath);
  }

  /**
   * Gets the filesystem path for an image
   */
  static getImageFilePath(imagePath: string): string {
    return path.join(process.cwd(), imagePath.replace(/^\//, ""));
  }
}
