import dotenv from "dotenv";

// Load test environment variables
dotenv.config({ path: ".env.test" });

// Set test environment
process.env.NODE_ENV = "test";

// Mock console.log in tests to reduce noise
global.console = {
  ...console,
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
};

// This file is just for setup, no tests needed
describe("Setup", () => {
  it("should configure test environment", () => {
    expect(process.env.NODE_ENV).toBe("test");
  });
});
