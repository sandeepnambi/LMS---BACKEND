import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import logger, { createLogger } from '../utils/logger';
import { AuthRequest } from '../types/express';

export const requestLogger = (req: AuthRequest, res: Response, next: NextFunction): void => {
  // Generate correlation ID
  const correlationId = req.headers['x-correlation-id'] as string || uuidv4();
  req.correlationId = correlationId;

  // Create logger with correlation ID
  const reqLogger = createLogger(correlationId);

  const startTime = Date.now();

  // Log request
  reqLogger.info('Incoming request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: req.user?._id,
  });

  // Log response
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logLevel = res.statusCode >= 400 ? 'error' : 'info';

    reqLogger[logLevel]('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?._id,
    });
  });

  // Add correlation ID to response headers
  res.setHeader('X-Correlation-ID', correlationId);

  next();
};

export const performanceLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = process.hrtime();

  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const duration = seconds * 1000 + nanoseconds / 1000000; // Convert to milliseconds

    if (duration > 1000) {
      // Log slow requests (> 1 second)
      logger.warn('Slow request detected', {
        method: req.method,
        url: req.url,
        duration: `${duration.toFixed(2)}ms`,
      });
    }
  });

  next();
};
