import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { verifyAccessToken } from '../utils/jwt';
import { AuthenticationError, AuthorizationError } from '../utils/AppError';
import User, { UserRole } from '../models/User';
import { AuthRequest } from '../types/express';

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('No token provided');
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    // Verify user still exists and is active
    const user = await User.findById(payload.userId).select('+isActive').lean();
    if (!user || !user.isActive) {
      throw new AuthenticationError('User no longer exists or is inactive');
    }

    // Create user object with all required fields
    const userPayload: Express.User = {
      ...payload,
      _id: new Types.ObjectId(payload.userId),
      email: user.email,
      name: `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`,
      role: user.role,
      sub: payload.userId,
      iat: payload.iat || 0,
      exp: payload.exp || 0
    };
    
    // Assign to req.user
    (req as AuthRequest).user = userPayload;

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      return next(new AuthenticationError('User not authenticated'));
    }

    if (!roles.includes(authReq.user.role as UserRole)) {
      return next(
        new AuthorizationError(`Access denied. Required roles: ${roles.join(', ')}`)
      );
    }

    next();
  };
};

// Optional authentication - doesn't fail if no token provided
export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = verifyAccessToken(token);

      const user = await User.findById(payload.userId);

      if (user && user.isActive) {
        // Create user object with all required fields
        const userPayload: Express.User = {
          ...payload,
          _id: new Types.ObjectId(payload.userId),
          email: user.email,
          name: `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`,
          role: user.role,
          sub: payload.userId,
          iat: payload.iat || 0,
          exp: payload.exp || 0
        };
        
        // Assign to req.user
        (req as AuthRequest).user = userPayload;
      }
    }
    next();
  } catch (error) {
    // Don't throw error for optional auth
    next();
  }
};
