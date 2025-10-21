import User, { IUser, UserRole } from '../models/User';
import { generateTokenPair, verifyRefreshToken, JwtPayload } from '../utils/jwt';
import {
  AuthenticationError,
  ConflictError,
  NotFoundError,
} from '../utils/AppError';
import logger from '../utils/logger';

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
  phone?: string;
  dateOfBirth?: Date;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Partial<IUser>;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export class AuthService {
  async register(data: RegisterData): Promise<AuthResponse> {
    // Check if user already exists
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Create new user
    const user = await User.create({
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role || UserRole.STUDENT,
      phone: data.phone,
      dateOfBirth: data.dateOfBirth,
    });

    // Generate tokens
    const payload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const tokens = generateTokenPair(payload);

    // Save refresh token
    user.refreshToken = tokens.refreshToken;
    await user.save();

    logger.info('User registered successfully', { userId: user._id, email: user.email });

    return {
      user: user.toJSON() as unknown as Partial<IUser>,
      tokens,
    };
  }

  async login(data: LoginData): Promise<AuthResponse> {
    // Find user with password field
    const user = await User.findOne({ email: data.email }).select('+password +refreshToken');
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AuthenticationError('Account is inactive. Please contact support.');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(data.password);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Generate tokens
    const payload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const tokens = generateTokenPair(payload);

    // Update last login and refresh token
    user.lastLogin = new Date();
    user.refreshToken = tokens.refreshToken;
    await user.save();

    logger.info('User logged in successfully', { userId: user._id, email: user.email });

    return {
      user: user.toJSON() as unknown as Partial<IUser>,
      tokens,
    };
  }

  async refreshTokens(refreshToken: string): Promise<AuthResponse['tokens']> {
    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);

    // Find user with refresh token
    const user = await User.findById(payload.userId).select('+refreshToken');
    if (!user || !user.isActive) {
      throw new AuthenticationError('Invalid refresh token');
    }

    // Verify stored refresh token matches
    if (user.refreshToken !== refreshToken) {
      throw new AuthenticationError('Invalid refresh token');
    }

    // Generate new tokens
    const newPayload: JwtPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const tokens = generateTokenPair(newPayload);

    // Update refresh token
    user.refreshToken = tokens.refreshToken;
    await user.save();

    logger.info('Tokens refreshed successfully', { userId: user._id });

    return tokens;
  }

  async logout(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Clear refresh token
    user.refreshToken = undefined;
    await user.save();

    logger.info('User logged out successfully', { userId: user._id });
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    logger.info('Password changed successfully', { userId: user._id });
  }

  async getUserProfile(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    return user;
  }

  async updateProfile(userId: string, updates: Partial<IUser>): Promise<IUser> {
    // Prevent updating sensitive fields
    const allowedUpdates = ['firstName', 'lastName', 'phone', 'dateOfBirth', 'bio', 'profileImage'];
    const filteredUpdates: Record<string, unknown> = {};
    
    Object.keys(updates).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key as keyof IUser];
      }
    });

    const user = await User.findByIdAndUpdate(userId, filteredUpdates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    logger.info('Profile updated successfully', { userId: user._id });

    return user;
  }
}

export default new AuthService();
