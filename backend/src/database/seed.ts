import pool from "../config/database";
import bcrypt from "bcryptjs";

async function seedCategories(): Promise<void> {
  const categories = [
    {
      name: "Laptops",
      slug: "laptops",
      description: "Portable computers for work and gaming",
      sort_order: 1,
    },
    {
      name: "Desktops",
      slug: "desktops",
      description: "Desktop computers and workstations",
      sort_order: 2,
    },
    {
      name: "Printers",
      slug: "printers",
      description: "Inkjet, laser, and multifunction printers",
      sort_order: 3,
    },
    {
      name: "Servers",
      slug: "servers",
      description: "Server hardware and components",
      sort_order: 4,
    },
    {
      name: "Consumer Electronics",
      slug: "consumer-electronics",
      description: "Tablets, smartphones, and accessories",
      sort_order: 5,
    },

    // Subcategories for Laptops
    {
      name: "Gaming Laptops",
      slug: "gaming-laptops",
      description: "High-performance laptops for gaming",
      sort_order: 1,
      parent_name: "Laptops",
    },
    {
      name: "Business Laptops",
      slug: "business-laptops",
      description: "Professional laptops for business use",
      sort_order: 2,
      parent_name: "Laptops",
    },
    {
      name: "Ultrabooks",
      slug: "ultrabooks",
      description: "Thin and light premium laptops",
      sort_order: 3,
      parent_name: "Laptops",
    },

    // Subcategories for Desktops
    {
      name: "Gaming PCs",
      slug: "gaming-pcs",
      description: "High-performance desktop computers for gaming",
      sort_order: 1,
      parent_name: "Desktops",
    },
    {
      name: "Workstations",
      slug: "workstations",
      description: "Professional workstations for demanding tasks",
      sort_order: 2,
      parent_name: "Desktops",
    },
    {
      name: "All-in-One PCs",
      slug: "all-in-one-pcs",
      description: "Space-saving desktop computers",
      sort_order: 3,
      parent_name: "Desktops",
    },
  ];

  try {
    // First, insert parent categories
    const parentCategories = categories.filter((cat) => !cat.parent_name);
    for (const category of parentCategories) {
      await pool.query(
        "INSERT INTO categories (name, slug, description, sort_order) VALUES ($1, $2, $3, $4) ON CONFLICT (slug) DO NOTHING",
        [
          category.name,
          category.slug,
          category.description,
          category.sort_order,
        ]
      );
    }

    // Then, insert subcategories with parent references
    const subcategories = categories.filter((cat) => cat.parent_name);
    for (const category of subcategories) {
      const parentResult = await pool.query(
        "SELECT id FROM categories WHERE name = $1",
        [category.parent_name]
      );
      if (parentResult.rows.length > 0) {
        const parentId = parentResult.rows[0].id;
        await pool.query(
          "INSERT INTO categories (name, slug, description, sort_order, parent_id) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING",
          [
            category.name,
            category.slug,
            category.description,
            category.sort_order,
            parentId,
          ]
        );
      }
    }

    console.log("✓ Categories seeded successfully");
  } catch (error) {
    console.error("Error seeding categories:", error);
    throw error;
  }
}

async function seedUsers(): Promise<void> {
  const users = [
    {
      email: "admin@techstore.com",
      password: "admin123",
      first_name: "Admin",
      last_name: "User",
      phone: "+1-555-0100",
      is_admin: true,
    },
    {
      email: "john.doe@example.com",
      password: "password123",
      first_name: "John",
      last_name: "Doe",
      phone: "+1-555-0101",
      is_admin: false,
    },
    {
      email: "jane.smith@example.com",
      password: "password123",
      first_name: "Jane",
      last_name: "Smith",
      phone: "+1-555-0102",
      is_admin: false,
    },
  ];

  try {
    for (const user of users) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await pool.query(
        "INSERT INTO users (email, password_hash, first_name, last_name, phone, is_admin) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING",
        [
          user.email,
          hashedPassword,
          user.first_name,
          user.last_name,
          user.phone,
          user.is_admin,
        ]
      );
    }

    console.log("✓ Users seeded successfully");
  } catch (error) {
    console.error("Error seeding users:", error);
    throw error;
  }
}

async function seedProducts(): Promise<void> {
  try {
    // Get category IDs
    const laptopsResult = await pool.query(
      "SELECT id FROM categories WHERE slug = $1",
      ["laptops"]
    );
    const gamingLaptopsResult = await pool.query(
      "SELECT id FROM categories WHERE slug = $1",
      ["gaming-laptops"]
    );
    const desktopsResult = await pool.query(
      "SELECT id FROM categories WHERE slug = $1",
      ["desktops"]
    );

    if (laptopsResult.rows.length === 0 || desktopsResult.rows.length === 0) {
      console.log("Categories not found, skipping product seeding");
      return;
    }

    const laptopsCategoryId = laptopsResult.rows[0].id;
    const gamingLaptopsCategoryId =
      gamingLaptopsResult.rows.length > 0
        ? gamingLaptopsResult.rows[0].id
        : laptopsCategoryId;
    const desktopsCategoryId = desktopsResult.rows[0].id;

    const products = [
      {
        name: "Dell XPS 13 Laptop",
        slug: "dell-xps-13-laptop",
        description:
          "Ultra-portable laptop with stunning display and premium build quality",
        specifications: JSON.stringify({
          processor: "Intel Core i7-1165G7",
          memory: "16GB LPDDR4x",
          storage: "512GB SSD",
          display: '13.3" FHD+ (1920x1200)',
          graphics: "Intel Iris Xe Graphics",
          weight: "2.64 lbs",
        }),
        price: 1299.99,
        category_id: laptopsCategoryId,
        brand: "Dell",
        model: "XPS 13",
        sku: "DELL-XPS13-001",
        stock_quantity: 25,
        images: JSON.stringify([
          "/images/products/dell-xps-13-1.jpg",
          "/images/products/dell-xps-13-2.jpg",
        ]),
      },
      {
        name: "ASUS ROG Strix Gaming Laptop",
        slug: "asus-rog-strix-gaming-laptop",
        description:
          "High-performance gaming laptop with RTX graphics and RGB keyboard",
        specifications: JSON.stringify({
          processor: "AMD Ryzen 7 5800H",
          memory: "32GB DDR4",
          storage: "1TB NVMe SSD",
          display: '15.6" FHD 144Hz',
          graphics: "NVIDIA GeForce RTX 3070",
          weight: "5.07 lbs",
        }),
        price: 1899.99,
        category_id: gamingLaptopsCategoryId,
        brand: "ASUS",
        model: "ROG Strix G15",
        sku: "ASUS-ROG-G15-001",
        stock_quantity: 15,
        images: JSON.stringify([
          "/images/products/asus-rog-strix-1.jpg",
          "/images/products/asus-rog-strix-2.jpg",
        ]),
      },
      {
        name: "HP Pavilion Desktop PC",
        slug: "hp-pavilion-desktop-pc",
        description: "Reliable desktop computer for everyday computing tasks",
        specifications: JSON.stringify({
          processor: "Intel Core i5-11400",
          memory: "16GB DDR4",
          storage: "512GB SSD + 1TB HDD",
          graphics: "Intel UHD Graphics 730",
          ports: "USB 3.0, HDMI, Ethernet",
        }),
        price: 699.99,
        category_id: desktopsCategoryId,
        brand: "HP",
        model: "Pavilion TP01",
        sku: "HP-PAV-TP01-001",
        stock_quantity: 30,
        images: JSON.stringify(["/images/products/hp-pavilion-desktop-1.jpg"]),
      },
    ];

    for (const product of products) {
      await pool.query(
        `INSERT INTO products (name, slug, description, specifications, price, category_id, brand, model, sku, stock_quantity, images) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (slug) DO NOTHING`,
        [
          product.name,
          product.slug,
          product.description,
          product.specifications,
          product.price,
          product.category_id,
          product.brand,
          product.model,
          product.sku,
          product.stock_quantity,
          product.images,
        ]
      );
    }

    console.log("✓ Products seeded successfully");
  } catch (error) {
    console.error("Error seeding products:", error);
    throw error;
  }
}

async function runSeed(): Promise<void> {
  try {
    console.log("Starting database seeding...");

    await seedCategories();
    await seedUsers();
    await seedProducts();

    console.log("Database seeding completed successfully!");
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  runSeed()
    .then(() => {
      console.log("Seeding process completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding process failed:", error);
      process.exit(1);
    });
}

export { runSeed };
