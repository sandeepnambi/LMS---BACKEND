import { Types } from 'mongoose';
import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface JwtPayload {
      // Standard JWT fields
      sub?: string;
      iat: number;
      exp: number;
      
      // Custom fields
      userId: string;
      email: string;
      role: string;
    }

    interface User extends JwtPayload {
      _id: Types.ObjectId;
      email: string;
      name: string;
      role: string;
    }

    interface Request {
      user?: User;
      body: any;
      query: any;
      params: any;
      headers: {
        [key: string]: string | string[] | undefined;
        authorization?: string;
      };
    }
  }
}

export interface AuthRequest extends Express.Request {
  user: Express.User;
  correlationId?: string;
  method: string;
  url: string;
  ip: string;
  get: (name: string) => string | undefined;
}

export type RequestHandler = (req: AuthRequest, res: Response, next: NextFunction) => Promise<void> | void;
