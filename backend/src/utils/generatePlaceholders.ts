import pool from "../config/database";
import { ImageService } from "../services/imageService";
import { logger } from "./logger";

interface Product {
  id: number;
  name: string;
  images: string[];
}

/**
 * Generates placeholder images for products with missing image files
 */
export async function generateMissingPlaceholders(): Promise<void> {
  try {
    logger.info("Starting placeholder image generation...");

    // Get all products with their images
    const result = await pool.query(
      "SELECT id, name, images FROM products WHERE images IS NOT NULL"
    );
    const products: Product[] = result.rows;

    let placeholdersCreated = 0;

    for (const product of products) {
      const images = Array.isArray(product.images) ? product.images : [];

      for (let i = 0; i < images.length; i++) {
        const imagePath = images[i];
        const normalizedPath = ImageService.normalizeImagePath(imagePath);

        if (!ImageService.imageExists(normalizedPath)) {
          // Extract filename from path
          const filename =
            imagePath.split("/").pop() || `product-${product.id}-${i + 1}.jpg`;

          try {
            await ImageService.createPlaceholderImage(product.name, filename);
            placeholdersCreated++;
            logger.info(`Created placeholder for ${product.name}: ${filename}`);
          } catch (error) {
            logger.error(
              `Failed to create placeholder for ${product.name}`,
              error as Error
            );
          }
        }
      }
    }

    logger.info(
      `Placeholder generation completed. Created ${placeholdersCreated} placeholder images.`
    );
  } catch (error) {
    logger.error("Failed to generate placeholder images", error as Error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  generateMissingPlaceholders()
    .then(() => {
      console.log("Placeholder generation completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Placeholder generation failed:", error);
      process.exit(1);
    });
}
