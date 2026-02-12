import { Router, Request, Response } from "express";
import { AuthService } from "../services/authService";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  updatePasswordSchema,
} from "../validation/authValidation";
import { ApiResponse } from "../types";
import pool from "../config/database";

const router = Router();

// Initialize services
const repositoryFactory = new RepositoryFactory(pool);
const userRepository = repositoryFactory.getUserRepository();
const authService = new AuthService(userRepository);

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
      res.status(400).json({
        success: false,
        error: { message: error.details[0].message },
      } as ApiResponse);
      return;
    }

    // Register user
    const result = await authService.register(value);

    res.status(201).json({
      success: true,
      data: result,
    } as ApiResponse);
  } catch (error) {
    console.error("Registration error:", error);

    const message =
      error instanceof Error ? error.message : "Registration failed";
    const statusCode = message.includes("already exists") ? 409 : 500;

    res.status(statusCode).json({
      success: false,
      error: { message },
    } as ApiResponse);
  }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      res.status(400).json({
        success: false,
        error: { message: error.details[0].message },
      } as ApiResponse);
      return;
    }

    // Login user
    const result = await authService.login(value);

    res.json({
      success: true,
      data: result,
    } as ApiResponse);
  } catch (error) {
    console.error("Login error:", error);

    const message = error instanceof Error ? error.message : "Login failed";
    const statusCode = message.includes("Invalid") ? 401 : 500;

    res.status(statusCode).json({
      success: false,
      error: { message },
    } as ApiResponse);
  }
});

// POST /api/auth/reset-password
router.post(
  "/reset-password",
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Validate request body
      const { error, value } = resetPasswordSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: { message: error.details[0].message },
        } as ApiResponse);
        return;
      }

      // Send password reset
      await authService.resetPassword(value.email);

      // Always return success for security (don't reveal if email exists)
      res.json({
        success: true,
        data: {
          message:
            "If an account with that email exists, a password reset link has been sent.",
        },
      } as ApiResponse);
    } catch (error) {
      console.error("Password reset error:", error);

      res.status(500).json({
        success: false,
        error: { message: "Failed to process password reset request" },
      } as ApiResponse);
    }
  }
);

// POST /api/auth/update-password
router.post(
  "/update-password",
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Validate request body
      const { error, value } = updatePasswordSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: { message: error.details[0].message },
        } as ApiResponse);
        return;
      }

      // Verify reset token
      const tokenData = authService.verifyToken(value.token);
      if (tokenData.type !== "password-reset") {
        res.status(400).json({
          success: false,
          error: { message: "Invalid reset token" },
        } as ApiResponse);
        return;
      }

      // Update password
      await authService.updatePassword(tokenData.userId, value.newPassword);

      res.json({
        success: true,
        data: { message: "Password updated successfully" },
      } as ApiResponse);
    } catch (error) {
      console.error("Password update error:", error);

      const message =
        error instanceof Error ? error.message : "Failed to update password";
      const statusCode =
        message.includes("Invalid") || message.includes("expired") ? 400 : 500;

      res.status(statusCode).json({
        success: false,
        error: { message },
      } as ApiResponse);
    }
  }
);

export default router;
