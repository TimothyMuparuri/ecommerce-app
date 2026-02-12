import request from "supertest";
import app from "../index";
import jwt from "jsonwebtoken";

describe("User Account Management API Validation", () => {
  const jwtSecret = process.env.JWT_SECRET || "fallback-secret-key";

  // Create a valid JWT token for testing
  const createTestToken = (
    userId: number = 1,
    email: string = "test@example.com",
    isAdmin: boolean = false
  ) => {
    return jwt.sign({ userId, email, isAdmin }, jwtSecret, { expiresIn: "1h" });
  };

  describe("GET /api/users/profile", () => {
    it("should reject request without authentication token", async () => {
      const response = await request(app).get("/api/users/profile").expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Access token required");
    });

    it("should reject request with invalid token", async () => {
      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", "Bearer invalid-token")
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Invalid or expired token");
    });

    it("should accept request with valid token format", async () => {
      const token = createTestToken();

      // This will fail due to database connection, but we're testing the auth middleware
      const response = await request(app)
        .get("/api/users/profile")
        .set("Authorization", `Bearer ${token}`);

      // Should not be 401 or 403 (auth errors), but 500 (database error)
      expect(response.status).not.toBe(401);
      expect(response.status).not.toBe(403);
    });
  });

  describe("PUT /api/users/profile", () => {
    it("should reject request without authentication token", async () => {
      const response = await request(app)
        .put("/api/users/profile")
        .send({ first_name: "Updated" })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Access token required");
    });

    it("should reject invalid email format", async () => {
      const token = createTestToken();

      const response = await request(app)
        .put("/api/users/profile")
        .set("Authorization", `Bearer ${token}`)
        .send({ email: "invalid-email" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("valid email");
    });

    it("should reject invalid phone format", async () => {
      const token = createTestToken();

      const response = await request(app)
        .put("/api/users/profile")
        .set("Authorization", `Bearer ${token}`)
        .send({ phone: "invalid-phone-format-with-letters" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("pattern");
    });

    it("should accept valid profile update data", async () => {
      const token = createTestToken();

      const updateData = {
        first_name: "Updated",
        last_name: "User",
        phone: "+1234567890",
      };

      // This will fail due to database connection, but validation should pass
      const response = await request(app)
        .put("/api/users/profile")
        .set("Authorization", `Bearer ${token}`)
        .send(updateData);

      // Should not be 400 (validation error)
      expect(response.status).not.toBe(400);
    });
  });

  describe("GET /api/users/orders", () => {
    it("should reject request without authentication token", async () => {
      const response = await request(app).get("/api/users/orders").expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Access token required");
    });

    it("should accept valid pagination parameters", async () => {
      const token = createTestToken();

      // This will fail due to database connection, but parameter validation should pass
      const response = await request(app)
        .get("/api/users/orders?page=1&limit=5")
        .set("Authorization", `Bearer ${token}`);

      // Should not be 400 (validation error)
      expect(response.status).not.toBe(400);
    });
  });

  describe("GET /api/users/orders/:id", () => {
    it("should reject request without authentication token", async () => {
      const response = await request(app)
        .get("/api/users/orders/1")
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Access token required");
    });

    it("should reject invalid order ID", async () => {
      const token = createTestToken();

      const response = await request(app)
        .get("/api/users/orders/invalid-id")
        .set("Authorization", `Bearer ${token}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("Invalid order ID");
    });

    it("should accept valid order ID format", async () => {
      const token = createTestToken();

      // This will fail due to database connection, but ID validation should pass
      const response = await request(app)
        .get("/api/users/orders/123")
        .set("Authorization", `Bearer ${token}`);

      // Should not be 400 (validation error)
      expect(response.status).not.toBe(400);
    });
  });
});
