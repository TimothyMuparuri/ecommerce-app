import request from "supertest";
import app from "../index";

describe("App", () => {
  describe("GET /health", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/health").expect(200);

      expect(response.body).toHaveProperty("status", "OK");
      expect(response.body).toHaveProperty("timestamp");
    });
  });

  describe("GET /api", () => {
    it("should return API running message", async () => {
      const response = await request(app).get("/api").expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "Tech E-commerce API is running!"
      );
    });
  });

  describe("GET /nonexistent", () => {
    it("should return 404 for non-existent routes", async () => {
      const response = await request(app).get("/nonexistent");

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("success", false);
      expect(response.body.error).toHaveProperty("message");
    });
  });
});
