import { Response } from 'express';
import { z } from 'zod';
import authService from '../services/authService';
import { AuthRequest } from '../types/express';
import { sendSuccess } from '../utils/apiResponse';
import { emailSchema, passwordSchema, dateSchema } from '../utils/validators';
import { ValidationError } from '../utils/AppError';

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional(),
  dateOfBirth: dateSchema.optional(),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional(),
  dateOfBirth: dateSchema.optional(),
  bio: z.string().max(500).optional(),
  profileImage: z.string().url().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export class UserController {
  async register(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = registerSchema.parse(req.body);
      const processedData = {
        ...data,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      };
      const result = await authService.register(processedData);
      sendSuccess(res, result, 'User registered successfully', 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const details = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        throw new ValidationError('Registration validation failed. Please check your input data.', details);
      }
      throw error;
    }
  }

  async login(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = loginSchema.parse(req.body);
      const result = await authService.login(data);
      sendSuccess(res, result, 'Login successful');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const details = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        throw new ValidationError('Validation failed', details);
      }
      throw error;
    }
  }

  async refreshToken(req: AuthRequest, res: Response): Promise<void> {
    const { refreshToken } = req.body;
    const tokens = await authService.refreshTokens(refreshToken);
    sendSuccess(res, tokens, 'Tokens refreshed successfully');
  }

  async logout(req: AuthRequest, res: Response): Promise<void> {
    await authService.logout(req.user!._id.toString());
    sendSuccess(res, null, 'Logout successful');
  }

  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    const user = await authService.getUserProfile(req.user!._id.toString());
    sendSuccess(res, user, 'Profile retrieved successfully');
  }

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const updates = updateProfileSchema.parse(req.body);
      const processedUpdates = {
        ...updates,
        dateOfBirth: updates.dateOfBirth ? new Date(updates.dateOfBirth) : undefined,
      };
      const user = await authService.updateProfile(req.user!._id.toString(), processedUpdates);
      sendSuccess(res, user, 'Profile updated successfully');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const details = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        throw new ValidationError('Profile update validation failed. Please check your input data.', details);
      }
      throw error;
    }
  }

  async changePassword(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      await authService.changePassword(req.user!._id.toString(), currentPassword, newPassword);
      sendSuccess(res, null, 'Password changed successfully');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const details = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        throw new ValidationError('Validation failed', details);
      }
      throw error;
    }
  }
}

export default new UserController();
