import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserRepository } from "../repositories/UserRepository";
import { CreateUserInput, User } from "../repositories/UserRepository";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface AuthResponse {
  user: Omit<User, "password_hash">;
  token: string;
}

export class AuthService {
  private userRepository: UserRepository;
  private jwtSecret: string;

  constructor(userRepository: UserRepository) {
    this.userRepository = userRepository;
    this.jwtSecret = process.env.JWT_SECRET || "fallback-secret-key";
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    // Check if user already exists
    const existingUser = await this.userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    // Hash password
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(data.password, saltRounds);

    // Create user
    const createUserData: CreateUserInput = {
      email: data.email,
      password_hash,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone,
      is_admin: false,
    };

    const user = await this.userRepository.create(createUserData);

    // Generate JWT token
    const token = this.generateToken(user);

    // Return user without password hash
    const { password_hash: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    // Find user by email
    const user = await this.userRepository.findByEmail(credentials.email);
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      credentials.password,
      user.password_hash
    );
    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    // Generate JWT token
    const token = this.generateToken(user);

    // Return user without password hash
    const { password_hash: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async resetPassword(email: string): Promise<void> {
    // Find user by email
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      // Don't reveal if email exists or not for security
      return;
    }

    // Generate reset token (expires in 1 hour)
    const resetToken = jwt.sign(
      { userId: user.id, type: "password-reset" },
      this.jwtSecret,
      { expiresIn: "1h" }
    );

    // In a real application, you would send this token via email
    // For now, we'll just log it (this should be replaced with actual email service)
    console.log(`Password reset token for ${email}: ${resetToken}`);

    // TODO: Implement email service to send reset link
    // await emailService.sendPasswordResetEmail(email, resetToken);
  }

  async updatePassword(userId: number, newPassword: string): Promise<void> {
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(newPassword, saltRounds);

    const success = await this.userRepository.updatePassword(
      userId,
      password_hash
    );
    if (!success) {
      throw new Error("Failed to update password");
    }
  }

  verifyToken(token: string): { userId: number; type?: string } {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as any;
      return {
        userId: decoded.userId,
        type: decoded.type,
      };
    } catch (error) {
      throw new Error("Invalid or expired token");
    }
  }

  private generateToken(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        email: user.email,
        isAdmin: user.is_admin,
      },
      this.jwtSecret,
      { expiresIn: "7d" }
    );
  }
}
