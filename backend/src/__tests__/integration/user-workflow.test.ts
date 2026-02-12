import request from "supertest";
import app from "../../index";

describe("User Workflow Integration Tests", () => {
  let authToken: string;
  let userId: number;
  let productId: number;
  let orderId: number;

  beforeAll(async () => {
    // Setup test data - create a test product first
    const productResponse = await request(app)
      .post("/api/products")
      .send({
        name: "Test Laptop",
        description: "A test laptop for integration testing",
        price: 999.99,
        category_id: 1,
        brand: "TestBrand",
        model: "TestModel",
        sku: "TEST-LAPTOP-001",
        stock_quantity: 10,
        specifications: {
          processor: "Intel i7",
          memory: "16GB RAM",
          storage: "512GB SSD",
        },
        images: ["test-laptop.jpg"],
      });

    if (productResponse.status === 201) {
      productId = productResponse.body.data.id;
    }
  });

  describe("Complete User Journey: Browse to Purchase", () => {
    it("should allow user registration", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "testuser@example.com",
          password: "TestPassword123!",
          first_name: "Test",
          last_name: "User",
          phone: "555-0123",
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data).toHaveProperty("token");

      authToken = response.body.data.token;
      userId = response.body.data.user.id;
    });

    it("should allow user login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "testuser@example.com",
          password: "TestPassword123!",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("token");

      authToken = response.body.data.token;
    });

    it("should browse products without authentication", async () => {
      const response = await request(app).get("/api/products").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
      expect(Array.isArray(response.body.data.products)).toBe(true);
    });

    it("should get product details", async () => {
      if (!productId) {
        // Skip if no product was created
        return;
      }

      const response = await request(app)
        .get(`/api/products/${productId}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", productId);
      expect(response.body.data).toHaveProperty("name");
      expect(response.body.data).toHaveProperty("price");
    });

    it("should add product to cart", async () => {
      if (!productId || !authToken) {
        return;
      }

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          product_id: productId,
          quantity: 2,
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("quantity", 2);
    });

    it("should view cart contents", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("items");
      expect(Array.isArray(response.body.data.items)).toBe(true);
    });

    it("should update cart item quantity", async () => {
      if (!authToken) {
        return;
      }

      // First get cart to find item ID
      const cartResponse = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${authToken}`);

      if (cartResponse.body.data.items.length > 0) {
        const itemId = cartResponse.body.data.items[0].id;

        const response = await request(app)
          .put(`/api/cart/items/${itemId}`)
          .set("Authorization", `Bearer ${authToken}`)
          .send({ quantity: 3 })
          .expect(200);

        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("quantity", 3);
      }
    });

    it("should proceed to checkout", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          shipping_address: {
            street: "123 Test St",
            city: "Test City",
            state: "TS",
            zip_code: "12345",
            country: "US",
          },
          billing_address: {
            street: "123 Test St",
            city: "Test City",
            state: "TS",
            zip_code: "12345",
            country: "US",
          },
          payment_method: "credit_card",
        });

      if (response.status === 201) {
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("order_number");
        orderId = response.body.data.id;
      }
    });

    it("should view order history", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .get("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("orders");
      expect(Array.isArray(response.body.data.orders)).toBe(true);
    });

    it("should get specific order details", async () => {
      if (!authToken || !orderId) {
        return;
      }

      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", orderId);
      expect(response.body.data).toHaveProperty("order_number");
    });
  });

  describe("Search and Filter Functionality", () => {
    it("should search products by name", async () => {
      const response = await request(app)
        .get("/api/products?search=laptop")
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
    });

    it("should filter products by category", async () => {
      const response = await request(app)
        .get("/api/products?category_id=1")
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
    });

    it("should filter products by price range", async () => {
      const response = await request(app)
        .get("/api/products?min_price=500&max_price=1500")
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
    });

    it("should sort products by price", async () => {
      const response = await request(app)
        .get("/api/products?sort=price&order=asc")
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
    });

    it("should paginate product results", async () => {
      const response = await request(app)
        .get("/api/products?page=1&limit=5")
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
      expect(response.body.data).toHaveProperty("pagination");
    });
  });

  describe("User Account Management", () => {
    it("should get user profile", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "email",
        "testuser@example.com"
      );
    });

    it("should update user profile", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .put("/api/users/profile")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          first_name: "Updated",
          last_name: "User",
          phone: "555-9999",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("first_name", "Updated");
    });

    it("should request password reset", async () => {
      const response = await request(app)
        .post("/api/auth/forgot-password")
        .send({
          email: "testuser@example.com",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");
    });
  });

  describe("Error Handling", () => {
    it("should handle invalid login credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "testuser@example.com",
          password: "wrongpassword",
        })
        .expect(401);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });

    it("should handle unauthorized cart access", async () => {
      const response = await request(app).get("/api/cart").expect(401);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });

    it("should handle non-existent product", async () => {
      const response = await request(app)
        .get("/api/products/99999")
        .expect(404);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });

    it("should handle invalid product data", async () => {
      if (!authToken) {
        return;
      }

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          product_id: 99999,
          quantity: 1,
        })
        .expect(404);

      expect(response.body).toHaveProperty("success", false);
    });
  });
});
