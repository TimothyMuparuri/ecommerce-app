import request from "supertest";
import app from "../../index";

describe("Admin Workflow Integration Tests", () => {
  let adminToken: string;
  let productId: number;
  let categoryId: number;
  let orderId: number;
  let userId: number;

  beforeAll(async () => {
    // Create admin user for testing
    const adminResponse = await request(app).post("/api/auth/register").send({
      email: "admin@example.com",
      password: "AdminPassword123!",
      first_name: "Admin",
      last_name: "User",
      phone: "555-0001",
      is_admin: true,
    });

    if (adminResponse.status === 201) {
      adminToken = adminResponse.body.data.token;
    }

    // Create a regular user for order testing
    const userResponse = await request(app).post("/api/auth/register").send({
      email: "customer@example.com",
      password: "CustomerPassword123!",
      first_name: "Customer",
      last_name: "User",
      phone: "555-0002",
    });

    if (userResponse.status === 201) {
      userId = userResponse.body.data.user.id;
    }
  });

  describe("Admin Authentication and Dashboard", () => {
    it("should allow admin login", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "admin@example.com",
          password: "AdminPassword123!",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("token");
      expect(response.body.data.user).toHaveProperty("is_admin", true);

      adminToken = response.body.data.token;
    });

    it("should access admin dashboard metrics", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/dashboard")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("metrics");
    });
  });

  describe("Category Management", () => {
    it("should create a new category", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .post("/api/categories")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Test Category",
          slug: "test-category",
          description: "A test category for integration testing",
          sort_order: 1,
          is_active: true,
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("name", "Test Category");

      categoryId = response.body.data.id;
    });

    it("should get all categories", async () => {
      const response = await request(app).get("/api/categories").expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("categories");
      expect(Array.isArray(response.body.data.categories)).toBe(true);
    });

    it("should update category", async () => {
      if (!adminToken || !categoryId) {
        return;
      }

      const response = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Test Category",
          description: "Updated description",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "name",
        "Updated Test Category"
      );
    });
  });

  describe("Product Management", () => {
    it("should create a new product", async () => {
      if (!adminToken || !categoryId) {
        return;
      }

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Admin Test Laptop",
          description: "A laptop created by admin for testing",
          price: 1299.99,
          category_id: categoryId,
          brand: "AdminBrand",
          model: "AdminModel",
          sku: "ADMIN-LAPTOP-001",
          stock_quantity: 15,
          specifications: {
            processor: "Intel i9",
            memory: "32GB RAM",
            storage: "1TB SSD",
          },
          images: ["admin-laptop.jpg"],
          is_active: true,
        })
        .expect(201);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("name", "Admin Test Laptop");
      expect(response.body.data).toHaveProperty("price", 1299.99);

      productId = response.body.data.id;
    });

    it("should get all products with admin details", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("products");
      expect(Array.isArray(response.body.data.products)).toBe(true);
    });

    it("should update product information", async () => {
      if (!adminToken || !productId) {
        return;
      }

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Admin Test Laptop",
          price: 1399.99,
          stock_quantity: 20,
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "name",
        "Updated Admin Test Laptop"
      );
      expect(response.body.data).toHaveProperty("price", 1399.99);
    });

    it("should manage inventory levels", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/inventory")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("inventory");
    });

    it("should get low stock alerts", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/inventory/low-stock")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("low_stock_items");
    });
  });

  describe("Order Management", () => {
    beforeAll(async () => {
      // Create a test order first
      if (userId && productId) {
        const userToken = await request(app).post("/api/auth/login").send({
          email: "customer@example.com",
          password: "CustomerPassword123!",
        });

        if (userToken.status === 200) {
          const orderResponse = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${userToken.body.data.token}`)
            .send({
              shipping_address: {
                street: "456 Customer St",
                city: "Customer City",
                state: "CS",
                zip_code: "54321",
                country: "US",
              },
              billing_address: {
                street: "456 Customer St",
                city: "Customer City",
                state: "CS",
                zip_code: "54321",
                country: "US",
              },
              payment_method: "credit_card",
            });

          if (orderResponse.status === 201) {
            orderId = orderResponse.body.data.id;
          }
        }
      }
    });

    it("should get all orders", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("orders");
      expect(Array.isArray(response.body.data.orders)).toBe(true);
    });

    it("should get specific order details", async () => {
      if (!adminToken || !orderId) {
        return;
      }

      const response = await request(app)
        .get(`/api/admin/orders/${orderId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", orderId);
    });

    it("should update order status", async () => {
      if (!adminToken || !orderId) {
        return;
      }

      const response = await request(app)
        .put(`/api/admin/orders/${orderId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          status: "processing",
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("status", "processing");
    });

    it("should filter orders by status", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/orders?status=processing")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("orders");
    });

    it("should filter orders by date range", async () => {
      if (!adminToken) {
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const response = await request(app)
        .get(`/api/admin/orders?start_date=${today}&end_date=${today}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("orders");
    });
  });

  describe("User Management", () => {
    it("should get all users", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("users");
      expect(Array.isArray(response.body.data.users)).toBe(true);
    });

    it("should get specific user details", async () => {
      if (!adminToken || !userId) {
        return;
      }

      const response = await request(app)
        .get(`/api/admin/users/${userId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("id", userId);
    });

    it("should update user information", async () => {
      if (!adminToken || !userId) {
        return;
      }

      const response = await request(app)
        .put(`/api/admin/users/${userId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          first_name: "Updated Customer",
          is_active: true,
        })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty(
        "first_name",
        "Updated Customer"
      );
    });
  });

  describe("Analytics and Reporting", () => {
    it("should get sales analytics", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/analytics/sales")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("sales_data");
    });

    it("should get product performance analytics", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/analytics/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("product_analytics");
    });

    it("should get customer analytics", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .get("/api/admin/analytics/customers")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("customer_analytics");
    });

    it("should generate sales report", async () => {
      if (!adminToken) {
        return;
      }

      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      const endDate = new Date();

      const response = await request(app)
        .get(
          `/api/admin/reports/sales?start_date=${
            startDate.toISOString().split("T")[0]
          }&end_date=${endDate.toISOString().split("T")[0]}`
        )
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body.data).toHaveProperty("report");
    });
  });

  describe("Admin Error Handling", () => {
    it("should prevent non-admin access to admin endpoints", async () => {
      // Create regular user token
      const userResponse = await request(app).post("/api/auth/login").send({
        email: "customer@example.com",
        password: "CustomerPassword123!",
      });

      if (userResponse.status === 200) {
        const userToken = userResponse.body.data.token;

        const response = await request(app)
          .get("/api/admin/dashboard")
          .set("Authorization", `Bearer ${userToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("success", false);
        expect(response.body).toHaveProperty("error");
      }
    });

    it("should handle invalid product creation", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "", // Invalid empty name
          price: -100, // Invalid negative price
        })
        .expect(400);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });

    it("should handle non-existent order update", async () => {
      if (!adminToken) {
        return;
      }

      const response = await request(app)
        .put("/api/admin/orders/99999")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          status: "shipped",
        })
        .expect(404);

      expect(response.body).toHaveProperty("success", false);
      expect(response.body).toHaveProperty("error");
    });
  });
});
