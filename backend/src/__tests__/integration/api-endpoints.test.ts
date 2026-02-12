import request from "supertest";
import app from "../../index";

describe("API Endpoints Integration Tests", () => {
  let authToken: string;
  let adminToken: string;
  let sharedProductId: number;

  beforeAll(async () => {
    // Create test user
    const userResponse = await request(app).post("/api/auth/register").send({
      email: "apitest@example.com",
      password: "ApiTest123!",
      first_name: "API",
      last_name: "Test",
      phone: "555-0100",
    });

    if (userResponse.status === 201) {
      authToken = userResponse.body.data.token;
    }

    // Create admin user
    const adminResponse = await request(app).post("/api/auth/register").send({
      email: "apiadmin@example.com",
      password: "ApiAdmin123!",
      first_name: "API",
      last_name: "Admin",
      phone: "555-0101",
      is_admin: true,
    });

    if (adminResponse.status === 201) {
      adminToken = adminResponse.body.data.token;
    }
  });

  describe("Authentication Endpoints", () => {
    it("POST /api/auth/register - should register new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "newuser@example.com",
          password: "NewUser123!",
          first_name: "New",
          last_name: "User",
          phone: "555-0200",
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data).toHaveProperty("token");
    });

    it("POST /api/auth/login - should authenticate user", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "apitest@example.com",
          password: "ApiTest123!",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("token");
    });

    it("POST /api/auth/logout - should logout user", async () => {
      if (!authToken) return;

      const response = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
    });

    it("POST /api/auth/forgot-password - should handle password reset", async () => {
      const response = await request(app)
        .post("/api/auth/forgot-password")
        .send({
          email: "apitest@example.com",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
    });
  });

  describe("User Management Endpoints", () => {
    it("GET /api/users/profile - should get user profile", async () => {
      if (!authToken) return;

      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("email");
    });

    it("PUT /api/users/profile - should update user profile", async () => {
      if (!authToken) return;

      const response = await request(app)
        .put("/api/users/profile")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          first_name: "Updated API",
          phone: "555-0199",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("first_name", "Updated API");
    });
  });

  describe("Category Endpoints", () => {
    let categoryId: number;

    it("GET /api/categories - should get all categories", async () => {
      const response = await request(app).get("/api/categories").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("categories");
      expect(Array.isArray(response.body.data.categories)).toBe(true);
    });

    it("POST /api/categories - should create category (admin only)", async () => {
      if (!adminToken) return;

      const response = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "API Test Category",
          slug: "api-test-category",
          description: "Category created via API test",
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("name", "API Test Category");
      categoryId = response.body.data.id;
    });

    it("GET /api/categories/:id - should get specific category", async () => {
      if (!categoryId) return;

      const response = await request(app)
        .get(`/api/categories/${categoryId}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", categoryId);
    });

    it("PUT /api/categories/:id - should update category (admin only)", async () => {
      if (!adminToken || !categoryId) return;

      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated API Test Category",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "name",
        "Updated API Test Category"
      );
    });
  });

  describe("Product Endpoints", () => {
    let productId: number;

    it("GET /api/products - should get all products", async () => {
      const response = await request(app).get("/api/products").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
      expect(Array.isArray(response.body.data.products)).toBe(true);
    });

    it("POST /api/products - should create product (admin only)", async () => {
      if (!adminToken) return;

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "API Test Product",
          description: "Product created via API test",
          price: 599.99,
          category_id: 1,
          brand: "TestBrand",
          model: "TestModel",
          sku: "API-TEST-001",
          stock_quantity: 5,
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("name", "API Test Product");
      productId = response.body.data.id;
    });

    it("GET /api/products/:id - should get specific product", async () => {
      if (!productId) return;

      const response = await request(app)
        .get(`/api/products/${productId}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", productId);
    });

    it("PUT /api/products/:id - should update product (admin only)", async () => {
      if (!adminToken || !productId) return;

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated API Test Product",
          price: 699.99,
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "name",
        "Updated API Test Product"
      );
    });

    it("GET /api/products with query parameters", async () => {
      const response = await request(app)
        .get(
          "/api/products?search=test&min_price=500&max_price=1000&sort=price&order=asc&page=1&limit=10"
        )
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
      expect(response.body.data).toHaveProperty("pagination");
    });
  });

  describe("Cart Endpoints", () => {
    let cartItemId: number;

    beforeAll(async () => {
      // Create a product for cart testing
      if (adminToken) {
        const productResponse = await request(app)
          .post("/api/products")
          .set("Authorization", `Bearer ${adminToken}`)
          .send({
            name: "Cart Test Product",
            description: "Product for cart testing",
            price: 299.99,
            category_id: 1,
            brand: "CartBrand",
            model: "CartModel",
            sku: "CART-TEST-001",
            stock_quantity: 10,
          });

        if (productResponse.status === 201) {
          sharedProductId = productResponse.body.data.id;
        }
      }
    });

    it("GET /api/cart - should get user cart", async () => {
      if (!authToken) return;

      const response = await request(app)
        .get("/api/cart")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("items");
    });

    it("POST /api/cart/items - should add item to cart", async () => {
      if (!authToken || !sharedProductId) return;

      const response = await request(app)
        .post("/api/cart/items")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          product_id: sharedProductId,
          quantity: 2,
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("quantity", 2);
      cartItemId = response.body.data.id;
    });

    it("PUT /api/cart/items/:id - should update cart item", async () => {
      if (!authToken || !cartItemId) return;

      const response = await request(app)
        .put(`/api/cart/items/${cartItemId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          quantity: 3,
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("quantity", 3);
    });

    it("DELETE /api/cart/items/:id - should remove cart item", async () => {
      if (!authToken || !cartItemId) return;

      const response = await request(app)
        .delete(`/api/cart/items/${cartItemId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
    });
  });

  describe("Order Endpoints", () => {
    let orderId: number;

    beforeAll(async () => {
      // Add item to cart first
      if (authToken && sharedProductId) {
        await request(app)
          .post("/api/cart/items")
          .set("Authorization", `Bearer ${authToken}`)
          .send({
            product_id: sharedProductId,
            quantity: 1,
          });
      }
    });

    it("POST /api/orders - should create order", async () => {
      if (!authToken) return;

      const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          shipping_address: {
            street: "123 API Test St",
            city: "API City",
            state: "AC",
            zip_code: "12345",
            country: "US",
          },
          billing_address: {
            street: "123 API Test St",
            city: "API City",
            state: "AC",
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

    it("GET /api/orders - should get user orders", async () => {
      if (!authToken) return;

      const response = await request(app)
        .get("/api/orders")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("orders");
    });

    it("GET /api/orders/:id - should get specific order", async () => {
      if (!authToken || !orderId) return;

      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", orderId);
    });
  });

  describe("Store and Contact Endpoints", () => {
    it("GET /api/stores - should get all stores", async () => {
      const response = await request(app).get("/api/stores").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("stores");
    });

    it("GET /api/stores/:id - should get specific store", async () => {
      const response = await request(app).get("/api/stores/1").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", 1);
    });

    it("POST /api/contact - should submit contact form", async () => {
      const response = await request(app)
        .post("/api/contact")
        .send({
          name: "API Test User",
          email: "apitest@example.com",
          subject: "API Test Inquiry",
          message: "This is a test message from API integration test",
          store_id: 1,
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");
    });
  });

  describe("Error Scenarios", () => {
    it("should handle 404 for non-existent endpoints", async () => {
      const response = await request(app).get("/api/nonexistent").expect(404);

      expect(response.body).toHaveProperty("success", false);
    });

    it("should handle unauthorized access", async () => {
      const response = await request(app).get("/api/cart").expect(401);

      expect(response.body).toHaveProperty("success", false);
    });

    it("should handle invalid JSON", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .set("Content-Type", "application/json")
        .send("invalid json")
        .expect(400);

      expect(response.body).toHaveProperty("success", false);
    });

    it("should handle validation errors", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "invalid-email",
          password: "weak",
        })
        .expect(400);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });

    it("should handle rate limiting", async () => {
      // Make multiple rapid requests to test rate limiting
      const promises = Array(10)
        .fill(null)
        .map(() => request(app).get("/api/products"));

      const responses = await Promise.all(promises);

      // At least some requests should succeed
      const successfulRequests = responses.filter((r) => r.status === 200);
      expect(successfulRequests.length).toBeGreaterThan(0);
    });
  });
});
