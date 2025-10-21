import jwt, { SignOptions, Algorithm } from 'jsonwebtoken';
import { config } from '../config';
import { AuthenticationError } from './AppError';

export interface JwtPayload extends jwt.JwtPayload {
  // Standard JWT fields (extended from JwtPayload)
  sub?: string;
  iat?: number;
  exp?: number;
  
  // Custom fields
  userId: string;
  email: string;
  role: string;
}

// Omit standard JWT fields that will be added by jwt.sign()
type JwtSignPayload = Omit<JwtPayload, 'iat' | 'exp' | 'iss' | 'aud'>;

export const generateAccessToken = (payload: JwtSignPayload): string => {
  const signOptions: SignOptions = {
    expiresIn: config.jwt.expiresIn as unknown as number, // Type assertion to match expected type
    algorithm: 'HS256' as Algorithm, // Explicitly specify the algorithm
  };
  
  return jwt.sign(
    { ...payload, sub: payload.userId } as JwtPayload,
    config.jwt.secret,
    signOptions
  );
};

export const generateRefreshToken = (payload: JwtSignPayload): string => {
  const signOptions: SignOptions = {
    expiresIn: config.jwt.refreshExpiresIn as unknown as number, // Type assertion to match expected type
    algorithm: 'HS256' as Algorithm,
  };
  
  return jwt.sign(
    { ...payload, sub: payload.userId } as JwtPayload,
    config.jwt.refreshSecret,
    signOptions
  );
};

export const verifyAccessToken = (token: string): JwtPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    return decoded as JwtPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Access token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthenticationError('Invalid access token');
    }
    throw new AuthenticationError('Token verification failed');
  }
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.refreshSecret);
    return decoded as JwtPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Refresh token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthenticationError('Invalid refresh token');
    }
    throw new AuthenticationError('Token verification failed');
  }
};

export const generateTokenPair = (payload: JwtPayload) => {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};
