import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { sendError } from '../utils/apiResponse';
import logger from '../utils/logger';
import { config } from '../config';
import { AuthRequest } from '../types/express';

interface ErrorResponse {
  message: string;
  statusCode: number;
  errorCode: string;
  details?: unknown;
}

const handleZodError = (error: ZodError): ErrorResponse => {
  const details = error.errors.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
  }));

  return {
    message: 'Validation failed',
    statusCode: 400,
    errorCode: 'VALIDATION_ERROR',
    details,
  };
};

const handleMongooseError = (error: any): ErrorResponse => {
  // Duplicate key error
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    return {
      message: `Duplicate value for ${field}`,
      statusCode: 409,
      errorCode: 'DUPLICATE_ERROR',
    };
  }

  // Validation error
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((err: any) => ({
      field: err.path,
      message: err.message,
    }));

    return {
      message: 'Validation failed',
      statusCode: 400,
      errorCode: 'VALIDATION_ERROR',
      details,
    };
  }

  // Cast error (invalid ObjectId)
  if (error.name === 'CastError') {
    return {
      message: `Invalid ${error.path}: ${error.value}`,
      statusCode: 400,
      errorCode: 'CAST_ERROR',
    };
  }

  return {
    message: error.message || 'Database error',
    statusCode: 500,
    errorCode: 'DATABASE_ERROR',
  };
};

const handleJWTError = (): ErrorResponse => {
  return {
    message: 'Invalid token',
    statusCode: 401,
    errorCode: 'INVALID_TOKEN',
  };
};

const handleJWTExpiredError = (): ErrorResponse => {
  return {
    message: 'Token expired',
    statusCode: 401,
    errorCode: 'TOKEN_EXPIRED',
  };
};

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const correlationId = (req as AuthRequest).correlationId;

  let errorResponse: ErrorResponse;

  // Handle known errors
  if (err instanceof AppError) {
    errorResponse = {
      message: err.message,
      statusCode: err.statusCode,
      errorCode: err.constructor.name.replace('Error', '').toUpperCase(),
      details: err.details,
    };
  } else if (err instanceof ZodError) {
    errorResponse = handleZodError(err);
  } else if (err.name === 'JsonWebTokenError') {
    errorResponse = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    errorResponse = handleJWTExpiredError();
  } else if (err.name === 'MongoError' || err.name === 'MongooseError' || err.name === 'ValidationError' || err.name === 'CastError') {
    errorResponse = handleMongooseError(err);
  } else {
    // Unknown error
    errorResponse = {
      message: config.env === 'production' ? 'Internal server error' : err.message,
      statusCode: 500,
      errorCode: 'INTERNAL_ERROR',
    };
  }

  // Log error
  logger.error('Error occurred', {
    correlationId,
    error: {
      name: err.name,
      message: err.message,
      stack: config.env === 'development' ? err.stack : undefined,
    },
    request: {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    },
  });

  // Send error response
  sendError(
    res,
    errorResponse.message,
    errorResponse.statusCode,
    errorResponse.errorCode,
    config.env === 'development' ? errorResponse.details : undefined,
    correlationId
  );
};

// Handle 404 errors
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

// Handle async errors
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
