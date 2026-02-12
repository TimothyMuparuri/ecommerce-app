import request from "supertest";
import app from "../index";

describe("Authentication API Validation", () => {
  describe("POST /api/auth/register", () => {
    it("should reject registration with invalid email", async () => {
      const userData = {
        email: "invalid-email",
        password: "password123",
        first_name: "Test",
        last_name: "User",
      };

      const response = await request(app)
        .post("/api/auth/register")
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("valid email");
    });

    it("should reject registration with short password", async () => {
      const userData = {
        email: "test2@example.com",
        password: "123",
        first_name: "Test",
        last_name: "User",
      };

      const response = await request(app)
        .post("/api/auth/register")
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("8 characters");
    });

    it("should reject registration with missing required fields", async () => {
      const userData = {
        email: "test@example.com",
        password: "password123",
        // Missing first_name and last_name
      };

      const response = await request(app)
        .post("/api/auth/register")
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("required");
    });
  });

  describe("POST /api/auth/login", () => {
    it("should reject login with missing fields", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@example.com" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("required");
    });

    it("should reject login with invalid email format", async () => {
      const loginData = {
        email: "invalid-email",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/login")
        .send(loginData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("valid email");
    });
  });

  describe("POST /api/auth/reset-password", () => {
    it("should reject invalid email format", async () => {
      const resetData = {
        email: "invalid-email",
      };

      const response = await request(app)
        .post("/api/auth/reset-password")
        .send(resetData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("valid email");
    });

    it("should reject missing email", async () => {
      const response = await request(app)
        .post("/api/auth/reset-password")
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("required");
    });
  });

  describe("POST /api/auth/update-password", () => {
    it("should reject missing token", async () => {
      const updateData = {
        newPassword: "newpassword123",
      };

      const response = await request(app)
        .post("/api/auth/update-password")
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("required");
    });

    it("should reject short password", async () => {
      const updateData = {
        token: "some-token",
        newPassword: "123",
      };

      const response = await request(app)
        .post("/api/auth/update-password")
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain("8 characters");
    });
  });
});
